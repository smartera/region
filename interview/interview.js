'use strict';
const $=s=>document.getElementById(s),topics=["산업을 선택한 이유","연구가 이루어진 곳과 성과가 쓰인 곳","이웃 지역과의 경쟁과 협력","사업에 참여한 주체와 참여하지 않은 주체","연구개발 이후의 지원","결정할 권한과 부담할 책임","기타"],usage=['담당 연구자만 참고','익명 요약 허용','익명 요약 및 익명 직접 인용 허용'],titles=['01 지역의 여건','02 정책·사업·투자 판단','03 경험과 종합 의견','04 우선 투자와 지원 방향','05 다른 해석과 추가 의견'];
const unpack=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
const endpoint='https://regional-rnd-replies-26.chris-retera.chatgpt.site/submit';
const spki='MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEA7V3P9kcg0tuacYxvXitPUbpsSx35vrmb7VLZS7nZMiGAJ/Vo1x78cnBLbZnxj+V0IGXe8Rof73IVqVnjJQvfLiAG38PD4nm/WTyrRB880ZOnE+EuZwF2sDWNG5rCnGtNsQ4WO+1j8YZxd7k3F7w4KUhZUWg0E1ef0xsfVwMpODPchZGAoKSVQE9R77UTBJ+rANAYPwm51aswcQYwRyUU36ellqGcY9ZuuBGnhZYzsYsyCezbQkhVYIpsRj2mohm5dRxUBqek6e2EpbKAxRXB2ZsvuxZuwC+AqytYK+FrnYVjDqVzOj1t2OalFZ3WPPD9mhfiEX8Oq/wqVNOqP2nj+RSC1CAij5POj9VwEQTfN/KKzWNikiE5fpm5YUfxn0N6jN8WQGjXu+5z2DhDI8RzJdO0jNG7L29J7cyvNaguCQL0h58XFGL0AbTRuz83Npe9uz4si0WrwR7m0JyP2nb+r4XhCjHQQ9GCSK5PwOSPx30ivXTIn9Jh6joVGYUXFzZtAgMBAAE=';
const read=()=>({formVersion:2,respondent:$('respondent').value.trim(),institution:$('institution').value.trim(),profile:$('profile').value.trim(),answers:[1,2,3,4,5].map(i=>$('a'+i).value.trim()),tags:Array.from(document.querySelectorAll('input[name=subject]:checked'),x=>Number(x.value)),permission:Number(document.querySelector('input[name=permission]:checked').value)});
let submitted=false, sending=false, cached=null, current=null;
function report(v){
 const lines=[['성명',v.respondent],['재직 기관·지자체',v.institution],['활용 범위',usage[v.permission]]];
 if(v.profile)lines.push(['지역·업무',v.profile]);
 v.answers.forEach((a,i)=>{
 if(i===2&&v.tags.length)lines.push(['선택한 주제',v.tags.map(k=>topics[k]).join(' · ')]);
 if(a)lines.push([titles[i],a])
 });
 return lines
}
function save(){
 const v=submitted?current:read();
 if(!v.answers.some(Boolean)){notify('답변을 한 문항 이상 작성해 주세요.');return}
 download(new Blob(['\ufeff지역 R&D 예산 서면 인터뷰\r\n\r\n'+report(v).map(([t,s])=>'['+t+']\r\n'+s).join('\r\n\r\n')],{type:'text/plain;charset=utf-8'}),'지역RD_서면인터뷰_작성본.txt');
 if(!submitted)notify('작성본 다운로드를 요청했습니다. 웹으로 제출하려면 제출 전 확인을 누르세요.')
}
function notify(s){$('msg').textContent=s;if(s)$('msg').focus()}
const pack=b=>{let s='';for(const v of new Uint8Array(b))s+=String.fromCharCode(v);return btoa(s)};
async function seal(v){
 const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const pk=await crypto.subtle.importKey('spki',unpack(spki),{name:'RSA-OAEP',hash:'SHA-256'},false,['wrapKey']);
 const sk=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt']);
 const k=await crypto.subtle.wrapKey('raw',sk,pk,{name:'RSA-OAEP'});
 const enc=s=>new TextEncoder().encode(s);
 const c=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc(id)},sk,enc(JSON.stringify(v)));
 return {v:1,id,iv:pack(iv),k:pack(k),c:pack(c)}
}
$('review').onclick=()=>{
 notify('');current=read();
 for(const [field,msg] of [['respondent','성명을 입력해 주세요.'],['institution','재직 중이거나 재직하셨던 지역혁신기관 또는 지자체명을 입력해 주세요.']]){
  const input=$(field); input.oninput=()=>input.setCustomValidity('');
  input.setCustomValidity(current[field]?'':msg);
  if(!input.reportValidity()){input.focus();return}
 }
 if(!current.answers.some(Boolean)){notify('답변을 한 문항 이상 작성해 주세요.');return}
 $('failed').textContent='';$('check').replaceChildren();$('summary').textContent=current.answers.filter(Boolean).length+'개 문항 작성 · '+usage[current.permission];
 for(const [t,s] of report(current)){
 const h=document.createElement('h3'),p=document.createElement('p');h.textContent=t;p.textContent=s;$('check').append(h,p)
 }
 $('confirm').showModal();$('check').scrollTop=0;
};
$('save').onclick=$('copy').onclick=save;
$('back').onclick=()=>$('confirm').close();
$('confirm').oncancel=e=>{if(sending)e.preventDefault()};
$('send').onclick=async()=>{
 if(submitted||sending||!current)return;
 sending=true;$('back').disabled=$('send').disabled=true;$('send').textContent='제출 중…';$('failed').textContent='';
 try{
 if(!crypto.subtle)throw Error();
 const value=JSON.stringify(current);
 if(!cached||cached.value!==value)cached={value,body:await seal(current)};
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),20000);
 try{
 const r=await fetch(endpoint,{method:'POST',body:JSON.stringify(cached.body),headers:{'Content-Type':'text/plain;charset=UTF-8'},credentials:'omit',referrerPolicy:'no-referrer',signal:ctl.signal});
 if(!r.ok)throw Error();
 const ack=await r.json();
 if(ack.ok!==true||ack.id!==cached.body.id)throw Error();
 }finally{clearTimeout(timer)}
 submitted=true;$('confirm').close();$('draft').hidden=true;document.querySelector('aside').hidden=true;
 $('receipt').textContent='접수번호　'+cached.body.id.slice(0,12).toUpperCase();$('done').hidden=false;$('done').focus();$('done').scrollIntoView();
 }catch{$('failed').textContent='접수 여부를 확인하지 못했습니다. 같은 내용으로 다시 제출해도 중복 접수되지 않습니다. 계속 실패하면 돌아가서 작성본을 저장한 뒤 요청 메일에 회신해 주세요.'}
 finally{sending=false;$('back').disabled=$('send').disabled=false;$('send').textContent='답변 제출'}
};
window.addEventListener('beforeunload',e=>{const v=read();if(!submitted&&(v.respondent||v.institution||v.profile||v.answers.some(Boolean))){e.preventDefault();e.returnValue=''}});

