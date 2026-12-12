import test from 'node:test';
import assert from 'node:assert/strict';
import { createThemeController, APPEARANCE_KEY } from '../src/composables/theme-controller.mjs';

function browser({dark=false,saved={},legacy=false,blocked=false,defaultAppearance='system',noMedia=false}={}) {
  const values = new Map(Object.entries(saved)), mediaListeners = new Set(), storageListeners = new Set(), snapshots = [];
  const classes = new Set(), variables = new Map(), rootVariables = new Map(), attributes = new Map();
  const media = {matches:dark};
  if (legacy) {
    media.addListener = fn=>mediaListeners.add(fn);
    media.removeListener = fn=>mediaListeners.delete(fn);
  } else {
    media.addEventListener = (_,fn)=>mediaListeners.add(fn);
    media.removeEventListener = (_,fn)=>mediaListeners.delete(fn);
  }
  const win = {addEventListener:(_,fn)=>storageListeners.add(fn),removeEventListener:(_,fn)=>storageListeners.delete(fn)};
  if (!noMedia) win.matchMedia = ()=>media;
  const doc = {body:{classList:{toggle:(name,on)=>on?classes.add(name):classes.delete(name)},style:{setProperty:(name,value)=>variables.set(name,value)}},documentElement:{style:{setProperty:(name,value)=>rootVariables.set(name,value)},setAttribute:(name,value)=>attributes.set(name,value)}};
  const storage = {getItem:key=>{if(blocked)throw Error('blocked');return values.get(key)??null;},setItem:(key,value)=>{if(blocked)throw Error('blocked');values.set(key,value);}};
  const config = {defaultAppearance,light:{primaryColor:'#17191c',primaryColorRgb:'23,25,28',primaryColorHover:'#363a40',backgroundColor:'#ffffff',cardBackground:'#ffffff',textColor:'#17191c',secondaryTextColor:'#85888e',borderColor:'#eceef0',shadowColor:'#00000005'},dark:{primaryColor:'#f0f1f3',primaryColorRgb:'240,241,243',primaryColorHover:'#d6d9df',backgroundColor:'#121416',cardBackground:'#191c1f',textColor:'#f0f1f3',secondaryTextColor:'#9ca1a8',borderColor:'#2c3035',shadowColor:'#0000001a'}};
  const controller = createThemeController({config,window:win,document:doc,storage,onChange:s=>snapshots.push(s)});
  function systemChange(matches) {media.matches=matches;for(const listener of mediaListeners)listener({matches});}
  function storageChange(key,value) {if(key===null)values.clear();else if(value===null)values.delete(key);else values.set(key,value);for(const listener of storageListeners)listener({key});}
  return {controller,values,classes,variables,rootVariables,attributes,snapshots,systemChange,storageChange,mediaListeners,storageListeners};
}

test('system appearance follows the device in both directions despite old cached colors',()=>{
  const b=browser({dark:true,saved:{theme:'light'}});b.controller.start();
  assert.deepEqual(b.controller.getSnapshot(),{appearance:'system',theme:'dark'});
  assert.ok(b.classes.has('dark-theme'));assert.equal(b.variables.get('--text-color'),'#f0f1f3');
  assert.equal(b.rootVariables.get('color-scheme'),'dark');
  assert.equal(b.attributes.get('data-theme'),'dark');
  assert.equal(b.values.has(APPEARANCE_KEY),false);
  b.systemChange(false);assert.equal(b.classes.has('dark-theme'),false);
  assert.equal(b.variables.get('--background-color'),'#ffffff');assert.equal(b.rootVariables.get('color-scheme'),'light');
  assert.equal(b.attributes.get('data-theme'),'light');
  b.systemChange(true);assert.equal(b.controller.getSnapshot().theme,'dark');
  assert.equal(b.values.get('theme'),'dark');assert.equal(b.controller.getSnapshot().appearance,'system');
});

test('explicit choices persist and switching back to system immediately uses the current device theme',()=>{
  const b=browser({dark:true});b.controller.start();b.controller.setAppearance('light');
  b.systemChange(false);b.systemChange(true);assert.equal(b.controller.getSnapshot().theme,'light');
  const reloaded=browser({dark:true,saved:Object.fromEntries(b.values)});reloaded.controller.start();
  assert.deepEqual(reloaded.controller.getSnapshot(),{appearance:'light',theme:'light'});
  b.controller.setAppearance('system');assert.equal(b.controller.getSnapshot().theme,'dark');
  b.systemChange(false);assert.equal(b.controller.getSnapshot().theme,'light');
  assert.equal(b.values.get(APPEARANCE_KEY),'system');
});

test('one controller attaches one listener and cleans up/restarts correctly',()=>{
  const b=browser();b.controller.start();b.controller.start();assert.equal(b.mediaListeners.size,1);assert.equal(b.storageListeners.size,1);
  b.controller.stop();assert.equal(b.mediaListeners.size,0);assert.equal(b.storageListeners.size,0);
  const count=b.snapshots.length;b.systemChange(true);assert.equal(b.snapshots.length,count);
  b.controller.start();assert.equal(b.controller.getSnapshot().theme,'dark');
});

test('appearance changes sync across tabs without treating resolved colors as manual preferences',()=>{
  const b=browser({dark:true});b.controller.start();
  b.storageChange(APPEARANCE_KEY,'light');assert.equal(b.controller.getSnapshot().theme,'light');
  b.storageChange('theme','dark');assert.equal(b.controller.getSnapshot().theme,'light');
  b.storageChange(APPEARANCE_KEY,'system');assert.equal(b.controller.getSnapshot().theme,'dark');
  b.storageChange(null,null);assert.equal(b.controller.getSnapshot().appearance,'system');
});

test('blocked storage, old MediaQueryList APIs and unavailable device detection remain usable',()=>{
  const b=browser({dark:true,legacy:true,blocked:true});b.controller.start();b.systemChange(false);
  assert.equal(b.controller.getSnapshot().theme,'light');b.controller.setAppearance('dark');assert.equal(b.controller.getSnapshot().theme,'dark');
  b.controller.stop();assert.equal(b.mediaListeners.size,0);
  const noMedia=browser({noMedia:true});noMedia.controller.start();assert.equal(noMedia.controller.getSnapshot().theme,'light');
});

test('a configured fixed default can still be explicitly changed to system appearance',()=>{
  const b=browser({dark:false,defaultAppearance:'dark',saved:{[APPEARANCE_KEY]:'invalid'}});b.controller.start();
  assert.deepEqual(b.controller.getSnapshot(),{appearance:'dark',theme:'dark'});
  b.controller.setAppearance('system');assert.equal(b.controller.getSnapshot().theme,'light');
});
