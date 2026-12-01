const avif='./assets/campus-aerial.avif';
const webp='./assets/campus-aerial.webp';

export function loadSurveyPhoto(image){
  const doc=image.ownerDocument;
  if(!doc){
    // The native renderer loads local files without a browser image selector.
    image.onerror=()=>{image.onerror=null;image.src=webp;};
    image.src=avif;
    return;
  }
  // Match the atlas's <picture> selection before requesting any image bytes.
  const picture=doc.createElement('picture'),source=doc.createElement('source');
  source.type='image/avif';
  source.srcset=avif;
  picture.append(source,image);
  image.onerror=()=>{
    image.onerror=null;
    if(image.currentSrc!==image.src)source.remove();
  };
  image.src=webp;
}
