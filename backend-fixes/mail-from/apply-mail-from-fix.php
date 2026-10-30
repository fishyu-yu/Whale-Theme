<?php
declare(strict_types=1);

// Run inside the Xboard container. Default mode checks compatibility and syntax.
$mode = $argv[1] ?? '--check';
if (!in_array($mode, ['--check', '--apply'], true)) {
    fwrite(STDERR, "Usage: php apply-mail-from-fix.php [--check|--apply]\n");
    exit(2);
}

$root = realpath('/www');
$target = realpath('/www/app/Services/MailService.php');
if ($root === false || $target === false || !str_starts_with($target, $root . DIRECTORY_SEPARATOR)) {
    fwrite(STDERR, "Cannot locate MailService.php inside /www. No changes made.\n");
    exit(1);
}
$source = file_get_contents($target);
if ($source === false) {
    fwrite(STDERR, "Cannot read MailService.php. No changes made.\n");
    exit(1);
}
$marker = '// Whale Network: refresh the mailer after loading the current settings.';
if (str_contains($source, $marker)) {
    fwrite(STDOUT, "The mail-from fix is already present. No changes made.\n");
    exit(0);
}
$needle = <<<'OLD'
        try {
            if ($dbTemplate) {
OLD;
$replacement = <<<'NEW'
        try {
            // Whale Network: refresh the mailer after loading the current settings.
            $fromAddress = trim((string) (admin_setting('email_from_address') ?: config('mail.from.address')));
            if ($fromAddress === '') {
                throw new \RuntimeException('Mail sender address is empty. Configure email_from_address.');
            }
            $fromName = (string) (admin_setting('app_name') ?: config('mail.from.name', 'XBoard'));
            Config::set('mail.from.address', $fromAddress);
            Config::set('mail.from.name', $fromName);
            Mail::purge();
            Mail::alwaysFrom($fromAddress, $fromName);

            if ($dbTemplate) {
NEW;
$newline = str_contains($source, "\r\n") ? "\r\n" : "\n";
$needle = str_replace("\n", $newline, $needle);
$replacement = str_replace("\n", $newline, $replacement);
if (substr_count($source, $needle) !== 1 || !str_contains($source, "Config::set('mail.from.address'")) {
    fwrite(STDERR, "This MailService.php does not match the supported code. No changes made.\n");
    exit(1);
}
if (!function_exists('exec')) {
    fwrite(STDERR, "PHP exec() is unavailable; syntax validation is required. No changes made.\n");
    exit(1);
}
$patched = str_replace($needle, $replacement, $source);
$temporary = tempnam(dirname($target), '.mail-from-check-');
if ($temporary === false) {
    fwrite(STDERR, "Cannot create the syntax-check file. No changes made.\n");
    exit(1);
}
$exitCode = 0;
try {
    if (file_put_contents($temporary, $patched) !== strlen($patched)) {
        throw new RuntimeException('Cannot write the syntax-check file.');
    }
    exec(escapeshellarg(PHP_BINARY) . ' -l ' . escapeshellarg($temporary) . ' 2>&1', $output, $status);
    if ($status !== 0) {
        throw new RuntimeException("PHP syntax validation failed:\n" . implode("\n", $output));
    }
    if ($mode === '--check') {
        fwrite(STDOUT, "Compatible code and valid PHP syntax. Application file unchanged.\n");
    } else {
        $backup = $target . '.before-mail-from-' . date('Ymd-His') . '.bak';
        if (file_exists($backup) || !copy($target, $backup)) {
            throw new RuntimeException('Cannot create a fresh backup.');
        }
        if (!chmod($temporary, fileperms($target) & 0777)) {
            throw new RuntimeException('Cannot preserve file permissions.');
        }
        if (!rename($temporary, $target)) {
            throw new RuntimeException('Cannot replace MailService.php.');
        }
        fwrite(STDOUT, "Applied mail-from fix. Backup: {$backup}\n");
        fwrite(STDOUT, "Reload Horizon and request a fresh verification email to validate delivery.\n");
    }
} catch (Throwable $error) {
    fwrite(STDERR, $error->getMessage() . "\n");
    $exitCode = 1;
} finally {
    if (is_file($temporary)) {
        unlink($temporary);
    }
}
exit($exitCode);
