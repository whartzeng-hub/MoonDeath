export function ratio(value:number,max:number) {
  return Number.isFinite(value) && Number.isFinite(max) && max>0 ? Math.max(0,Math.min(1,value/max)) : 0;
}

export function meters(root:HTMLElement,hp:number,maxHp:number,mp:number,maxMp:number,insight:number) {
  if(!root.querySelector('.meter')) {
    root.classList.add('meters');
    root.innerHTML=['HP','MP','认知'].map(name=>
      '<div class="meter" role="progressbar" aria-label="'+name+'" aria-valuemin="0"><b>'+name+'</b><i><em></em></i></div>').join('');
  }
  const values=[[hp,maxHp],[mp,maxMp],[insight,48]];
  root.querySelectorAll<HTMLElement>('.meter').forEach((row,index)=>{
    const [value,max]=values[index];
    const fill=ratio(value,max);
    const prev=row.getAttribute('aria-valuenow');
    const bar=row.querySelector('em')!;
    if(prev!==null && Number(prev)>value && !document.body.classList.contains('still')) {
      bar.animate([{filter:'brightness(2.2)'},{filter:'none'}],{duration:400});
    }
    row.title=value+' / '+max;
    row.setAttribute('aria-valuenow',String(Math.round(fill*max)));
    row.setAttribute('aria-valuemax',String(max));
    bar.style.transform='scaleX('+fill+')';
  });
}
