import {directionProgress,selectedDirections,studyKey} from './directions.js?v=07e7909577d745d8';

export function grammarTopicProgress(state,topicId,now=Date.now(),progress=directionProgress(state,now)){
  const cards=state.cards.filter(c=>c.kind==='grammar'&&c.lang===state.settings.language&&c.grammarTopic===topicId),directions=selectedDirections(state,'grammar');
  let fresh=0,learning=0,learned=0;
  for(const card of cards){
    const stages=directions.map(d=>progress[studyKey(card.id,d)]);
    if(stages.every(p=>p?.learned))learned++;
    else if(stages.some(Boolean))learning++;
    else fresh++;
  }
  return {fresh,learning,learned,total:cards.length};
}
