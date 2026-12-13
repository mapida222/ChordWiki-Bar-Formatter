import {scaleChordTubeData} from './chordtube-duration.js';
export function prepareDurationChange({source,factor,current,generated,confirm}){
 const result=scaleChordTubeData(source,factor);
 if(current!==generated&&!confirm('手動で編集した出力があります。音価を変更して生成結果で上書きしますか？'))return null;
 return result;
}
export function setupDurationControls(hooks){
 const buttons=[...document.querySelectorAll('[data-duration-factor]')],output=document.getElementById('tube-output'),error=document.getElementById('tube-duration-error');let factor=1;
 const refresh=()=>buttons.forEach(b=>{b.disabled=!hooks.getData();b.setAttribute('aria-pressed',String(Number(b.dataset.durationFactor)===factor));});
 document.addEventListener('chordtube-source-changing',()=>{factor=1;hooks.setTransform(data=>scaleChordTubeData(data,1));error.textContent='';});
 document.addEventListener('chordtube-rendered',refresh);
 for(const button of buttons)button.addEventListener('click',()=>{const next=Number(button.dataset.durationFactor);if(next===factor)return;
  try{const source=hooks.getData();if(!source)return;const result=prepareDurationChange({source,factor:next,current:output.value,generated:hooks.getGenerated(),confirm:message=>window.confirm(message)});if(!result){hooks.status('音価変更を取り消しました。手動編集を保持しています。');return;}
   hooks.setTransform(data=>scaleChordTubeData(data,next));hooks.render();factor=next;error.textContent='';hooks.status('音価'+(factor===.5?'1/2':factor===2?'2倍':'等倍')+'で再計算しました。取得元のデータは保持しています。');
  }catch(e){error.textContent=e.message+' 前の変換結果を保持しています。';}finally{refresh();}
 });refresh();
}
