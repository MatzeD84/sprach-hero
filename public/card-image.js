export const MAX_IMAGE_LENGTH=500000;
export function validCardImage(value) {
  return value==='' || (typeof value==='string' && value.length<=MAX_IMAGE_LENGTH && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value));
}
export async function readCardImage(file) {
  if(!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>10*1024*1024)
    throw Error('Bitte ein JPG-, PNG- oder WebP-Bild bis 10 MB auswählen.');
  const url=await new Promise((resolve,reject)=>{
    const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Bild konnte nicht gelesen werden.'));reader.readAsDataURL(file);
  });
    const image=new Image();image.src=url;await image.decode();
    const scale=Math.min(1,960/Math.max(image.naturalWidth,image.naturalHeight));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    const context=canvas.getContext('2d');context.fillStyle='#f8faf5';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
    for(const quality of [.84,.7,.55,.4]) {
      const result=canvas.toDataURL('image/jpeg',quality);
      if(validCardImage(result))return result;
    }
    throw Error('Dieses Bild ist zu groß. Bitte ein kleineres Bild auswählen.');
}
