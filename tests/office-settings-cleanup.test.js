const {test}=require('node:test'), A=require('node:assert/strict'), fs=require('node:fs');
const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
test('Settings excludes duplicate news and replay/reset controls while preserving core controls',()=>{
 const settings=html.slice(html.indexOf('<section class="page modal-page" id="page-settings">'),html.indexOf('</main>',html.indexOf('<section class="page modal-page" id="page-settings">')));
 A.ok(settings.startsWith('<section'));
 for(const removed of ['settingsIntroReplay','settingsReset','Сбросит только настройки этой вкладки','Новости обновления']) A.ok(!settings.includes(removed),removed);
 for(const kept of ['settingGraphics','settingPerformance','performanceExport','officeLanguage','settingMotion','settingHaptics','settingSoundFx','settingsRestartGame']) A.match(settings,new RegExp('id="'+kept+'"'));
 for(const lang of ['ru','uk','en']) A.match(settings,new RegExp('name="office-language" value="'+lang+'"'));
 A.match(html,/officeConfirm\("НАЧАТЬ ИГРУ ЗАНОВО\?/);
 A.match(html,/window\.__officeIntroOpen=openIntro;/);
 A.match(html,/id="officeUpdatesOpen"/);
 for(const adapter of ['OfficeAtlasReleaseNotice','OfficeHospitalityReleaseNotice']){
  const start=html.indexOf(`window.setTimeout?.(()=>window.${adapter}?.install({`);
  A.ok(start>=0,adapter);const body=html.slice(start,html.indexOf('}),0);',start));
  A.match(body,/settings:\(\)=>null,/);A.match(body,/claim:/);A.match(body,/markSeen:/);
 }
});
