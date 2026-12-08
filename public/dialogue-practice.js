import {dialogueRoles} from './dialogue-data.js?v=101bd3079251c3b4';
import {closeIcon,audioIcon} from './icons.js?v=769731e7ce533883';
import {schedule} from './learning.js?v=e9a0d133e9e74a2b';
export const escapeDialogue = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const esc=escapeDialogue;

export function createDialoguePractice(ctx) {
  let d=null,card=null,direction=null,index=0,revealed=false,busy=false,rated=false,error='',finishedRating='',playing=false,playbackRun=0;
  function stopPlayback() {playbackRun++;playing=false;ctx.speaker.cancel();updatePlaybackButton();}
  function updatePlaybackButton() {
    const button=d?.querySelector('[data-dialogue-listen]');
    if(button){button.innerHTML=`${audioIcon()} ${playing?'Wiedergabe stoppen':'Ganzen Dialog anhören'}`;button.setAttribute('aria-pressed',String(playing));}
  }
  function close(){if(!busy){stopPlayback();d?.close();}}
  function open(id,preview=null) {
    stopPlayback();card=preview || ctx.card(id);if(!card)return;
    if(d?.isConnected)d.close();
    const element=document.createElement('dialog');d=element;
    d.className='dialogue-modal';d.setAttribute('aria-label',card.word);document.body.append(d);
    d.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
    d.addEventListener('close',()=>{if(d===element){stopPlayback();d=null;}element.remove();ctx.closed?.();});
    direction=ctx.direction(card.id);index=0;revealed=false;rated=false;error='';finishedRating='';
    d.showModal();render();
  }
  function utterance(turn,turnIndex) {
    const shown=turnIndex<index || revealed;
    const reverse=direction==='de-target',own=turn.role===dialogueRoles(card)[1];
    const pinyin=shown && card.lang==='zh' && turn.pinyin?`<p class="pinyin" lang="zh-Latn">${esc(turn.pinyin)}</p>`:'';
    const original=`<div class="dialogue-original"><div class="dialogue-original-copy"><p lang="${card.lang}">${esc(turn.text)}</p>${pinyin}</div>${ctx.sound()?`<button type="button" class="audio-button" data-dialogue-audio="${card.dialogue.turns.indexOf(turn)}" aria-label="Beitrag von ${esc(turn.role)} anhören">${audioIcon()}</button>`:''}</div>`;
    const german=`<p class="dialogue-prompt" lang="de">${esc(turn.translation)}</p>`;
    return `<article class="dialogue-bubble ${own?'own':'partner'}"><div class="dialogue-role">${esc(turn.role)}</div>${reverse?german:original}${shown?`<div class="dialogue-turn-answer">${reverse?original:german}</div>`:''}</article>`;

  }
  function render() {
    if(!d)return;
    const intervals=ctx.intervals(),good=schedule(ctx.progress(card.id,direction), 'good',intervals);
    const days=intervals[Math.max(0,good.phase-1)];
    const complete=index===card.dialogue.turns.length-1 && revealed;
    let body='',footer='';
    if(!direction) {
      body='<div class="dialogue-intro"><h3>Diese Richtung ist heute ausgeblendet.</h3><p>Du hast diesen Dialog heute bereits in der Gegenrichtung aufgedeckt. Morgen kannst du die andere Richtung üben.</p></div>';
      footer='<button class="primary" data-dialogue-close>Zur Übersicht</button>';
    } else if(rated) {
      body=`<div class="dialogue-intro"><h3>Dialog bewertet.</h3><p>${esc(finishedRating)}</p><p class="muted">Die Bewertung des gesamten Dialogs ist in deinem Lernstand und Lernreport gespeichert.</p></div>`;
      footer='<button class="primary" data-dialogue-close>Zur Übersicht</button>';
    } else {
      body=`<p class="dialogue-instruction">${complete?'Wie sicher warst du im gesamten Dialog?':'Übersetze diesen Beitrag und decke anschließend die Antwort auf.'}</p><div class="dialogue-conversation">${card.dialogue.turns.slice(0,index+1).map(utterance).join('')}</div>${complete && ctx.sound()?`<button type="button" class="dialogue-listen" data-dialogue-listen aria-pressed="${playing}">${audioIcon()} ${playing?'Wiedergabe stoppen':'Ganzen Dialog anhören'}</button>`:''}`;
      footer=complete?`<div class="ratings dialogue-ratings"><button data-dialogue-rate="again"><b>Nochmal</b><span>Dialog wiederholen</span></button><button data-dialogue-rate="hard"><b>Unsicher</b><span>−1 Phase</span></button><button data-dialogue-rate="good"><b>Gewusst</b><span>${good.learned?'Gelernt':`${days} ${days===1?'Tag':'Tage'}`}</span></button><button data-dialogue-rate="known"><b>Weiß ich</b><span>Direkt gelernt</span></button></div>`:revealed?'<button class="primary" data-dialogue-next>Weiter im Gespräch</button>':'<button class="primary" data-dialogue-reveal>Antwort aufdecken</button>';
    }
    d.innerHTML=`<div class="dialogue-modal-header"><div><h2>${esc(card.word)}</h2>${card.meaning!==card.word?`<p class="muted">${esc(card.meaning)}</p>`:''}${direction && !rated?`<small>${index+1} / ${card.dialogue.turns.length}</small>`:''}</div><button type="button" class="round-button" data-dialogue-close aria-label="Schließen">${closeIcon}</button></div><div class="dialogue-modal-body">${body}</div><p class="form-error dialogue-error" role="alert">${esc(error)}</p><div class="dialogue-modal-footer">${footer}</div>`;
    d.querySelectorAll('[data-dialogue-close]').forEach(b=>b.onclick=close);
    const reveal=d.querySelector('[data-dialogue-reveal]');
    if(reveal)reveal.onclick=async()=>{
      if(busy)return;busy=true;reveal.disabled=true;
      try {if(index===0)await ctx.view(card.id,direction);revealed=true;error='';}
      catch(e){error=e.message || 'Die Antwort konnte nicht aufgedeckt werden.';}
      finally{busy=false;render();}
    };
    const next=d.querySelector('[data-dialogue-next]');
    if(next)next.onclick=()=>{if(busy || !revealed)return;ctx.speaker.cancel();index++;revealed=false;render();};
    const listen=d.querySelector('[data-dialogue-listen]');
    if(listen)listen.onclick=async()=>{
      if(playing){stopPlayback();return;}
      stopPlayback();playing=true;const run=playbackRun;updatePlaybackButton();
      try {await ctx.speaker.playSequence(card.dialogue.turns.map(turn=>turn.text),card.lang);}
      finally {if(run===playbackRun){playing=false;updatePlaybackButton();}}
    };
    d.querySelectorAll('[data-dialogue-audio]').forEach(b=>b.onclick=()=>{stopPlayback();ctx.speaker.play(card.dialogue.turns[Number(b.dataset.dialogueAudio)].text,card.lang);});
    d.querySelectorAll('[data-dialogue-rate]').forEach(b=>b.onclick=async()=>{
      if(busy || !complete)return;busy=true;stopPlayback();
      d.querySelectorAll('button').forEach(el=>el.disabled=true);
      try {
        await ctx.rate(card.id,b.dataset.dialogueRate,direction);
        if(b.dataset.dialogueRate==='again'){index=0;revealed=false;}
        else {rated=true;finishedRating=b.dataset.dialogueRate==='known'?'Direkt als gelernt markiert.':b.dataset.dialogueRate==='hard'?'Eine Phase zurück; in zehn Minuten wieder fällig.':good.learned?'Als gelernt markiert.':`Nächste Wiederholung in ${days} ${days===1?'Tag':'Tagen'}.`;}
        error='';
      }catch(e){error=e.message || 'Die Bewertung konnte nicht gespeichert werden. Bitte erneut versuchen.';}
      finally{busy=false;render();}
    });
    const conversation=d.querySelector('.dialogue-conversation');if(conversation)conversation.scrollTop=conversation.scrollHeight;
    d.querySelector('[data-dialogue-reveal], [data-dialogue-next], [data-dialogue-rate]')?.focus({preventScroll:true});
  }
  return {open,close};
}
