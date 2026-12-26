// Turn a reviewed native-coordinate crop into an actual image. IIIF studies already
// have individual image URLs; this handles sources without a crop-capable IIIF API.
const previewCache=new Map();
export function imageSourceCrop(clientCrop,imageWidth,imageHeight){
  const [x,y,w,h]=clientCrop.rect;
  const [sourceWidth,sourceHeight]=clientCrop.sourceSize;
  if(!sourceWidth || !sourceHeight || !imageWidth || !imageHeight || w<=0 || h<=0)throw new Error('Invalid reference crop.');
  const sx=imageWidth/sourceWidth,sy=imageHeight/sourceHeight;
  const left=Math.max(0,Math.min(imageWidth-1,Math.round(x*sx)));
  const top=Math.max(0,Math.min(imageHeight-1,Math.round(y*sy)));
  const right=Math.min(imageWidth,Math.max(left+1,Math.round((x+w)*sx)));
  const bottom=Math.min(imageHeight,Math.max(top+1,Math.round((y+h)*sy)));
  return [left,top,right-left,bottom-top];
}
function loadSource(src,cache=false){
  if(cache && previewCache.has(src))return previewCache.get(src);
  const promise=new Promise((resolve,reject)=>{
    const image=new Image();
    if(/^https?:\/\//i.test(src))image.crossOrigin='anonymous';
    image.onload=()=>resolve(image);
    image.onerror=()=>reject(new Error('Reference source image could not be loaded.'));
    image.src=src;
  });
  if(cache){previewCache.set(src,promise);promise.catch(()=>previewCache.delete(src));while(previewCache.size>4)previewCache.delete(previewCache.keys().next().value);}
  return promise;
}
export async function cropReferenceCanvas(ref,{preview=false,maxDimension=Infinity}={}){
  const previewSource=preview && ref.thumbnail;
  let image;
  try{image=await loadSource(previewSource||ref.path,preview);}
  catch(error){if(!previewSource || previewSource===ref.path)throw error;image=await loadSource(ref.path,preview);}
  const rect=imageSourceCrop(ref.clientCrop,image.naturalWidth,image.naturalHeight);
  const scale=Math.min(1,maxDimension/Math.max(rect[2],rect[3]));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(rect[2]*scale));canvas.height=Math.max(1,Math.round(rect[3]*scale));
  const context=canvas.getContext('2d');if(!context)throw new Error('Reference crop canvas is unavailable.');
  context.drawImage(image,...rect,0,0,canvas.width,canvas.height);
  return canvas;
}
export async function cropReferencePreview(ref){
  const canvas=await cropReferenceCanvas(ref,{preview:true,maxDimension:320});
  return canvas.toDataURL('image/jpeg',.93);
}
export async function cropReferenceStudy(ref){
  const canvas=await cropReferenceCanvas(ref,{maxDimension:800});
  return canvas.toDataURL('image/png');
}
export async function cropReferenceFull(ref){
  const canvas=await cropReferenceCanvas(ref);
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('Could not render the reference crop.')),'image/png'));
  return URL.createObjectURL(blob);
}
