/* AFTERLIFE as an installable app (PWA).
   - Registers the service worker (sw.js), which keeps the game files for faster starts and offline play.
   - Shows "Install the app" on the title screen only when installing is really possible:
     on Chrome/Edge/Android it calls the browser's own install prompt; on iPhone/iPad Safari, where there is
     no prompt, it explains Share → Add to Home Screen. Once the game runs as an installed app, the button hides. */
const APP_STANDALONE=()=>matchMedia('(display-mode: fullscreen)').matches||matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const APP_IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let appPrompt=null;
document.body.classList.toggle('app',APP_STANDALONE());
function appInstallShow(){const b=$('bInstall');if(!b)return;b.classList.toggle('hide',APP_STANDALONE()||!(appPrompt||APP_IOS))}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();appPrompt=e;appInstallShow()});
addEventListener('appinstalled',()=>{appPrompt=null;appInstallShow();toast(t('app.installed'))});
$('bInstall').onclick=async()=>{
 if(appPrompt){const p=appPrompt;appPrompt=null;p.prompt();try{await p.userChoice}catch(e){}appInstallShow();return}
 modal(`<h3>${esc(t('app.title'))}</h3><p>${esc(t('app.ios.p'))}</p><ol><li>${esc(t('app.ios.1'))}</li><li>${esc(t('app.ios.2'))}</li><li>${esc(t('app.ios.3'))}</li></ol><button class="btn gold" data-close>${esc(t('ui.close'))}</button>`)};
appInstallShow();
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
