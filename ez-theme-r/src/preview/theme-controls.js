// Explicit development-only harness: simulate OS media changes without changing the user's device.
export function installThemeControls() {
  const query = '(prefers-color-scheme: dark)', nativeMatchMedia = window.matchMedia.bind(window);
  let dark = nativeMatchMedia(query).matches;
  const media = new EventTarget();
  Object.defineProperties(media,{matches:{get:()=>dark},media:{value:query}});
  media.addListener = handler=>media.addEventListener('change',handler);
  media.removeListener = handler=>media.removeEventListener('change',handler);
  window.matchMedia = value=>value === query ? media : nativeMatchMedia(value);
  const panel = document.createElement('aside');
  panel.setAttribute('aria-label','设备主题模拟（仅本地验证）');
  panel.style.cssText='position:fixed;right:12px;bottom:12px;z-index:5000;padding:12px;border:1px solid #64717c;border-radius:12px;background:#fff;color:#17191c;font:12px system-ui;box-shadow:0 4px 20px #0002;';
  const title=document.createElement('p');title.textContent='本地验证：模拟设备外观';title.style.marginBottom='8px';panel.append(title);
  for (const [label,value] of [['模拟浅色设备',false],['模拟深色设备',true]]) {
    const button=document.createElement('button');button.type='button';button.textContent=label;
    button.style.cssText='padding:8px 10px;margin-right:6px;border:1px solid #64717c;border-radius:8px;background:#fff;color:#17191c;';
    button.addEventListener('click',()=>{
      dark=value;const event=new Event('change');Object.defineProperty(event,'matches',{value:dark});media.dispatchEvent(event);
      title.textContent='本地验证：设备外观为' + (dark?'深色':'浅色');
    });
    panel.append(button);
  }
  document.body.append(panel);
}
