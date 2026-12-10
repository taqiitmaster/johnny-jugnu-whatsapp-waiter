/* Orda: password screen for the Kitchen and Owner pages. The password is checked on the server (api/login.js). */
(function(){
 var scr=document.documentElement.dataset.screen;
 if(scr!=='kitchen'&&scr!=='owner'&&scr!=='manager')return;
 var KEY='orda.session.'+scr, gate=document.getElementById('gate');
 function get(){try{return localStorage.getItem(KEY)||''}catch(e){return ''}}
 function set(t){try{t?localStorage.setItem(KEY,t):localStorage.removeItem(KEY)}catch(e){}}
 function open(){document.documentElement.classList.add('authed');gate.hidden=true;if(scr==='owner'&&/[?&]reset\b/.test(location.search)&&window.ordaReset)setTimeout(window.ordaReset,300)}
 function lock(msg){document.documentElement.classList.remove('authed');gate.hidden=false;var e=document.getElementById('gErr');e.textContent=msg||'';var p=document.getElementById('gPass');p.value='';setTimeout(function(){p.focus()},50)}
 var tok=get();
 if(tok){fetch('/api/login?token='+encodeURIComponent(tok)).then(function(r){return r.json()}).then(function(j){if(j&&j.ok&&j.role===scr)open();else{set('');lock('')}}).catch(function(){lock('Can’t reach the server. Check your internet and refresh.')})}
 else lock('');
 document.getElementById('gForm').addEventListener('submit',function(e){
  e.preventDefault();var btn=document.getElementById('gBtn'),err=document.getElementById('gErr'),pw=document.getElementById('gPass').value;
  if(!pw){err.textContent='Enter the password.';return}
  btn.disabled=true;btn.textContent='Checking…';err.textContent='';
  fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role:scr,password:pw})})
   .then(function(r){return r.json().then(function(j){return{s:r.status,j:j}})})
   .then(function(x){if(x.j&&x.j.ok&&x.j.token){set(x.j.token);open()}else lock(x.j&&x.j.error||'Wrong password.')})
   .catch(function(){lock('Can’t reach the server. Check your internet and try again.')})
   .then(function(){btn.disabled=false;btn.textContent='Sign in'});
 });
 var out=document.getElementById('logoutBtn');if(out)out.addEventListener('click',function(){set('');lock('You have signed out.')});
})();
