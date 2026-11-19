<?php

declare(strict_types=1);

use App\Exceptions\ApiException;
use App\Http\Middleware\TrustProxies;
use App\Http\Middleware\User as UserMiddleware;
use App\Http\Routes\V1\PassportRoute;
use App\Http\Routes\V1\UserRoute;
use App\Http\Routes\V2\PassportRoute as PassportRouteV2;
use App\Models\User;
use App\Services\Auth\LoginSessionMetadata;
use Illuminate\Config\Repository;
use Illuminate\Contracts\Http\Kernel as KernelContract;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Http\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\Facade;
use Illuminate\Support\Facades\Schema;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

// Run against a patched checkout with locked Composer dependencies. This
// bootstraps only the services needed for the actual route handlers; no .env,
// web server, network calls, Redis, or persistent database are used.
$source = realpath($argv[1] ?? '');
$autoload = $argv[2] ?? "$source/vendor/autoload.php";
if (PHP_SAPI !== 'cli' || !$source || !is_file("$source/app/Services/Auth/LoginSessionMetadata.php")
    || !is_file($autoload) || !extension_loaded('pdo_sqlite')) {
    fwrite(STDERR, "Usage: php test-login-devices.php <patched-xboard-root> [vendor/autoload.php]\nRequires pdo_sqlite and Composer dependencies from the Xboard lock file.\n");
    exit(2);
}

$loader = require $autoload;
$loader->setPsr4('App\\', ["$source/app"]);
require_once "$source/app/Helpers/Functions.php";

$app = new Application($source);
Facade::setFacadeApplication($app);
class_alias(Illuminate\Support\Facades\Auth::class, 'Auth'); // Used by the stock user middleware.
$app->instance('config', new Repository([
    'app' => ['locale' => 'en'],
    'view' => ['paths' => ["$source/resources/views"]],
    'auth' => require "$source/config/auth.php",
    'database' => ['default' => 'sqlite', 'connections' => ['sqlite' => ['driver' => 'sqlite', 'database' => ':memory:']]],
    'cache' => ['default' => 'array', 'stores' => ['array' => ['driver' => 'array'], 'redis' => ['driver' => 'array']]],
    'hashing' => ['driver' => 'bcrypt', 'bcrypt' => ['rounds' => 4]],
    'session' => ['driver' => 'array', 'lifetime' => 10, 'cookie' => 'local_test', 'path' => '/', 'domain' => null, 'secure' => true],
    'sanctum' => ['routes' => false],
    'v2board' => ['app_url' => 'https://panel.test', 'password_limit_enable' => false],
]));
$app->bind(KernelContract::class, Kernel::class);
$app->instance('request', Request::create('https://panel.test/'));
foreach ([
    Illuminate\Auth\AuthServiceProvider::class,
    Illuminate\Cache\CacheServiceProvider::class,
    Illuminate\Cookie\CookieServiceProvider::class,
    Illuminate\Database\DatabaseServiceProvider::class,
    Illuminate\Filesystem\FilesystemServiceProvider::class,
    Illuminate\Foundation\Providers\FormRequestServiceProvider::class,
    Illuminate\Hashing\HashServiceProvider::class,
    Illuminate\Session\SessionServiceProvider::class,
    Illuminate\Translation\TranslationServiceProvider::class,
    Illuminate\Validation\ValidationServiceProvider::class,
    Illuminate\View\ViewServiceProvider::class,
    Laravel\Sanctum\SanctumServiceProvider::class,
] as $provider) {
    $app->register($provider);
}
$app->boot();
date_default_timezone_set('Asia/Shanghai'); // Same as Xboard's config/app.php.
Date::setTestNow('2026-11-20 12:00:00');

$router = $app['router'];
$router->aliasMiddleware('user', UserMiddleware::class);
$router->group(['prefix' => 'api/v1'], function ($router) {
    (new PassportRoute())->map($router);
    (new UserRoute())->map($router);
});
$router->group(['prefix' => 'api/v2'], fn ($router) => (new PassportRouteV2())->map($router));

(require "$source/database/migrations/2019_12_14_000001_create_personal_access_tokens_table.php")->up();
(require "$source/database/migrations/2023_03_19_000000_create_v2_tables.php")->up();
require "$source/database/migrations/2023_08_14_221234_create_v2_settings_table.php";
(new CreateV2SettingsTable())->up();

function same(mixed $expected, mixed $actual, string $label): void
{
    if ($expected !== $actual) {
        throw new RuntimeException("$label\nExpected: " . var_export($expected, true) . "\nActual: " . var_export($actual, true));
    }
}

function hit(
    string $path,
    string $method = 'GET',
    array $input = [],
    array $server = [],
    ?User $statefulUser = null,
): Response {
    $json = $method === 'POST';
    $server += ['HTTP_ACCEPT' => 'application/json', 'REMOTE_ADDR' => '198.51.100.2'];
    if ($json) {
        $server['CONTENT_TYPE'] = 'application/json';
    }
    $request = Request::create('https://panel.test/api/' . $path, $method, $json ? [] : $input, [], [], $server,
        $json ? json_encode($input, JSON_THROW_ON_ERROR) : null);
    app('auth')->forgetGuards();
    app()->instance('request', $request);
    if ($statefulUser !== null) {
        app('auth')->guard('web')->setUser($statefulUser);
    }
    try {
        return (new TrustProxies())->handle($request, fn (Request $r) => app('router')->dispatch($r));
    } catch (ApiException $e) {
        return response()->json(['message' => $e->getMessage()], $e->getCode());
    }
}

function data(Response $response, int $status = 200): mixed
{
    same($status, $response->getStatusCode(), 'response HTTP status');
    return json_decode($response->getContent(), true, 512, JSON_THROW_ON_ERROR)['data'];
}

function issued(Response $response): array
{
    $body = data($response);
    same(['token', 'auth_data', 'is_admin'], array_keys($body), 'issuance response unchanged');
    $authorization = $body['auth_data'];
    same(true, str_starts_with($authorization, 'Bearer ') && !str_contains($authorization, '|'), 'raw bearer format');
    $pat = PersonalAccessToken::findToken(substr($authorization, 7));
    same(['*'], $pat?->abilities, 'Sanctum token and abilities');
    same(now()->addYear()->toISOString(), $pat->expires_at->toISOString(), 'unchanged one-year token lifetime');
    same($pat->tokenable->token, $body['token'], 'subscription token unchanged');
    return [$authorization, $pat->id, $pat->tokenable];
}

$pass = static fn (string $label) => fwrite(STDOUT, "PASS $label\n");
$login = 'v1/passport/auth/login';
$list = 'v1/user/getActiveSession';
$remove = 'v1/user/removeActiveSession';
$legacyUa = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
$credentials = ['email' => 'owner@example.test', 'password' => 'local-only password'];
$owner = app(App\Services\UserService::class)->createUser($credentials);
$owner->save();
$other = app(App\Services\UserService::class)->createUser(['email' => 'other@example.test']);
$other->save();
$old = $owner->createToken('pre-migration');
$otherToken = $other->createToken('other owner');
$expired = $owner->createToken('explicitly expired', ['*'], now()->subSecond());
$oldId = $old->accessToken->id;
$otherId = $otherToken->accessToken->id;
$migration = require "$source/database/migrations/2026_11_20_000001_add_login_metadata_to_personal_access_tokens.php";
$migration->up();

// Metadata contract, including proxy trust and ambiguous old native UA.
$metadata = static function (?string $ip, array $headers = []): array {
    $request = Request::create('https://panel.test/', 'POST', [], [], [], $headers + ['REMOTE_ADDR' => $ip, 'HTTP_USER_AGENT' => '']);
    return (new TrustProxies())->handle($request, LoginSessionMetadata::fromRequest(...));
};
same(['login_ip' => null, 'login_ua' => null, 'login_client_type' => 'unknown'], $metadata('invalid'), 'invalid address');
same('198.51.100.4', $metadata('198.51.100.4', ['HTTP_X_FORWARDED_FOR' => '203.0.113.79'])['login_ip'], 'untrusted peer cannot supply an IP');
same('2001:db8::42', $metadata('10.0.0.1', ['HTTP_X_FORWARDED_FOR' => '2001:db8::42'])['login_ip'], 'trusted peer and IPv6 client');
same('unknown', $metadata('198.51.100.4', ['HTTP_USER_AGENT' => $legacyUa, 'HTTP_ORIGIN' => 'https://panel.test'])['login_client_type'], 'legacy native UA remains ambiguous');
$fetch = ['HTTP_SEC_FETCH_MODE' => 'cors', 'HTTP_SEC_FETCH_SITE' => 'same-origin'];
same('web', $metadata('198.51.100.4', ['HTTP_USER_AGENT' => $legacyUa] + $fetch)['login_client_type'], 'browser corroborates legacy-looking UA');
same('app', $metadata('198.51.100.4', ['HTTP_USER_AGENT' => "$legacyUa WhaleNetworkApp/1.0 (windows)"] + $fetch)['login_client_type'], 'native product wins over browser signals');
same('unknown', $metadata('198.51.100.4', ['HTTP_USER_AGENT' => 'NotWhaleNetworkApp/1.0'])['login_client_type'], 'product token boundary');
same(null, $metadata('198.51.100.4', ['HTTP_USER_AGENT' => "bad\xFFua"])['login_ua'], 'invalid UTF-8 discarded');
same(null, $metadata('198.51.100.4', ['HTTP_USER_AGENT' => "bad\x00ua"])['login_ua'], 'control bytes discarded');
$long = $metadata('198.51.100.4', ['HTTP_USER_AGENT' => str_repeat('鲸', 300)])['login_ua'];
same(510, strlen($long), 'byte bound without splitting character');
same(true, mb_check_encoding($long, 'UTF-8'), 'bounded UA stays valid UTF-8');
$pass('login IP and UA capture');

// Run the real issuance endpoints. The quick-link generator does not issue a
// new PAT; redeeming its one-time code does. Includes the shared V2 action.
$appUa = "$legacyUa WhaleNetworkApp/1.0 (android)";
$webUa = 'Mozilla/5.0 (X11; Linux x86_64) Gecko/20100101 Firefox/143.0';
$failed = hit($login, 'POST', array_replace($credentials, ['password' => 'wrong password']));
same(400, $failed->getStatusCode(), 'failed credentials rejected');
same(3, PersonalAccessToken::count(), 'failed login does not issue token');
[$nativeAuth, $nativeId] = issued(hit($login, 'POST', $credentials + ['client_type' => 'web', 'ip' => '192.0.2.99'], [
    'REMOTE_ADDR' => '10.0.0.7', 'HTTP_X_FORWARDED_FOR' => '2001:db8::6', 'HTTP_USER_AGENT' => $appUa,
]));
[$registeredAuth, $registeredId] = issued(hit('v2/passport/auth/register', 'POST', [
    'email' => 'new@example.test', 'password' => 'new registration password',
], ['HTTP_USER_AGENT' => $appUa]));
$nativeHeader = ['HTTP_AUTHORIZATION' => $nativeAuth];
$beforeLink = PersonalAccessToken::count();
$url = data(hit('v1/user/getQuickLoginUrl', 'POST', ['redirect' => 'dashboard'], $nativeHeader));
same($beforeLink, PersonalAccessToken::count(), 'creating quick-login link does not issue token');
parse_str(explode('?', $url, 2)[1], $quick);
[$webAuth, $webId] = issued(hit('v2/passport/auth/token2Login', 'GET', ['verify' => $quick['verify']], ['HTTP_USER_AGENT' => $webUa]));
same(400, hit('v1/passport/auth/token2Login', 'GET', ['verify' => $quick['verify']])->getStatusCode(), 'one-time verify cannot be reused');
$registered = data(hit($list, server: ['HTTP_AUTHORIZATION' => $registeredAuth]));
same([$registeredId, 'app', true], [$registered[0]['id'], $registered[0]['client_type'], $registered[0]['is_current']], 'registration metadata and bearer auth');
$pass('password login, registration and quick-link issuance');

// The read request's headers are deliberately different. They must not
// overwrite the issuing request metadata, or fill pre-migration rows.
$response = hit($list, server: $nativeHeader + ['REMOTE_ADDR' => '203.0.113.9', 'HTTP_USER_AGENT' => $webUa]);
same(true, $response->headers->hasCacheControlDirective('no-store'), 'private session metadata is not cacheable');
$rows = array_column(data($response), null, 'id');
same([$webId, $nativeId, $oldId], array_keys($rows), 'owner-scoped, expired omitted, newest first');
same(['id', 'ip', 'ua', 'client_type', 'created_at', 'login_at', 'expires_at', 'is_current'], array_keys($rows[$nativeId]), 'display-only fields');
same(['2001:db8::6', $appUa, 'app', true], [$rows[$nativeId]['ip'], $rows[$nativeId]['ua'], $rows[$nativeId]['client_type'], $rows[$nativeId]['is_current']], 'accurate issuing request and current token');
same($rows[$nativeId]['created_at'], $rows[$nativeId]['login_at'], 'login time taken from issuance');
same(['unknown', null, null, null, false], [$rows[$oldId]['client_type'], $rows[$oldId]['ip'], $rows[$oldId]['ua'], $rows[$oldId]['login_at'], $rows[$oldId]['is_current']], 'no backfill on read');
same('web', $rows[$webId]['client_type'], 'quick login classified as web');
same(403, hit($list)->getStatusCode(), 'unauthenticated list blocked');
$webHeader = ['HTTP_AUTHORIZATION' => $webAuth];
$switched = array_column(data(hit($list, server: $webHeader)), null, 'id');
same([false, true], [$switched[$nativeId]['is_current'], $switched[$webId]['is_current']], 'same owner with second bearer selects different current row');
$pass('owner projection, stable metadata and request-token identity');

// Global expiration matches the guard even if a per-token expiry is null or
// still in the future. The response shows the earlier effective expiry.
config(['sanctum.expiration' => 30]);
$old->accessToken->forceFill(['created_at' => now()->subMinutes(30)])->save();
$both = $owner->createToken('per-token sooner', ['*'], now()->addMinutes(5))->accessToken;
$rows = array_column(data(hit($list, server: $nativeHeader)), null, 'id');
same(false, isset($rows[$oldId]), 'global expiry omits a legacy token exactly at the boundary');
same(false, isset($rows[$expired->accessToken->id]), 'per-token expiry omits a recent token');
same(now()->addMinutes(30)->toISOString(), $rows[$nativeId]['expires_at'], 'earlier global expiry displayed');
same(now()->addMinutes(5)->toISOString(), $rows[$both->id]['expires_at'], 'earlier per-token expiry displayed');
same(403, hit($list, server: ['HTTP_AUTHORIZATION' => 'Bearer ' . $old->plainTextToken])->getStatusCode(), 'actual guard rejects globally expired token');
config(['sanctum.expiration' => null]);
$pass('per-token and Sanctum global expiration');

// A cookie-authenticated request carries a TransientToken, not a PAT. It may
// see its own rows but cannot use current to delete any of them.
$statefulRows = data(hit($list, server: $nativeHeader, statefulUser: User::findOrFail($owner->id)));
same([], array_values(array_filter($statefulRows, fn ($row) => $row['is_current'])), 'transient session has no current PAT');
same(403, hit($remove, 'POST', ['session_id' => 'current'], $nativeHeader, User::findOrFail($owner->id))->getStatusCode(), 'transient session cannot revoke the supplied bearer');
same(true, data(hit($remove, 'POST', ['session_id' => (string) $otherId], $nativeHeader)), 'explicit foreign ID remains a no-op');
same(true, PersonalAccessToken::whereKey($otherId)->exists(), 'foreign token not deleted');
foreach ([null, true, [], '0', '1e0', '1.0', '9223372036854775808'] as $invalid) {
    same(422, hit($remove, 'POST', ['session_id' => $invalid], $nativeHeader)->getStatusCode(), 'malformed ID rejected');
}
same(403, hit($remove, 'POST', ['session_id' => 'current'])->getStatusCode(), 'unauthenticated revoke blocked');
same(true, data(hit($remove, 'POST', ['session_id' => (string) $oldId], $nativeHeader)), 'explicit owner ID removed');
same(false, PersonalAccessToken::whereKey($oldId)->exists(), 'explicit owner token deleted');
same(true, data(hit($remove, 'POST', ['session_id' => $both->id], $nativeHeader)), 'JSON integer ID also works');
same(false, PersonalAccessToken::whereKey($both->id)->exists(), 'explicit integer token deleted');
same(true, data(hit($remove, 'POST', ['session_id' => 'current', 'id' => $webId], $nativeHeader)), 'current revocation ignores supplied alternate ID');
same(403, hit($list, server: $nativeHeader)->getStatusCode(), 'deleted current bearer no longer authenticates');
same(200, hit($list, server: $webHeader)->getStatusCode(), 'second bearer still authenticates');
$pass('owner-only explicit/current revocation, including transient auth');

// Re-run on the same schema after rolling back just the added columns.
$tokenCount = PersonalAccessToken::count();
$migration->down();
same(false, Schema::hasColumn('personal_access_tokens', 'login_ip'), 'rollback removes only login metadata');
same($tokenCount, PersonalAccessToken::count(), 'rollback preserves token rows');
same($webId, PersonalAccessToken::findToken(substr($webAuth, 7))->id, 'rollback preserves existing token hash');
$pass('migration rollback preserves authentication data');
