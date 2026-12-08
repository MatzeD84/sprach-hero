import {directionProgress,selectedDirections,studyKey} from './directions.js?v=6af60eca95de7773';

export function grammarTopicProgress(state,topicId,now=Date.now()){
  const cards=state.cards.filter(c=>c.kind==='grammar'&&c.lang===state.settings.language&&c.grammarTopic===topicId),progress=directionProgress(state,now),directions=selectedDirections(state,'grammar');
  let fresh=0,learning=0,learned=0;
  for(const card of cards){
    const stages=directions.map(d=>progress[studyKey(card.id,d)]);
    if(stages.every(p=>p?.learned))learned++;
    else if(stages.some(Boolean))learning++;
    else fresh++;
  }
  return {fresh,learning,learned,total:cards.length};
}
