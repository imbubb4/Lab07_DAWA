const API = {
  signIn:  (b)=> fetch('/api/auth/signIn', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(b) }),
  signUp:  (b)=> fetch('/api/auth/signUp', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(b) }),
  me:      ()=> fetch('/api/users/me',     { headers:{ Authorization:`Bearer ${sessionStorage.getItem('token')||''}` } }),
  users:   ()=> fetch('/api/users',        { headers:{ Authorization:`Bearer ${sessionStorage.getItem('token')||''}` } })
};

function saveToken(t){ sessionStorage.setItem('token', t); }
function clearToken(){ sessionStorage.removeItem('token'); }

function parseJwt(t){ try{ return JSON.parse(atob(t.split('.')[1])); }catch{ return null; } }
function isExpired(t){ const p = parseJwt(t); return !p?.exp || (Date.now()/1000) >= p.exp; }

document.addEventListener('DOMContentLoaded', async ()=>{
  const path  = location.pathname;
  const token = sessionStorage.getItem('token');

  // mostrar enlace Admin solo si el token contiene el rol 'admin'
  try{
    const adminNav = document.getElementById('adminNav');
    const p = parseJwt(token || '');
    if (adminNav) adminNav.style.display = (p?.roles||[]).includes('admin') ? '' : 'none';
  }catch(e){ /* ignore */ }

  // expira → fuera
  if(token && isExpired(token)){ clearToken(); if(path !== '/signIn') location.replace('/signIn'); return; }

  // rutas protegidas
  const protectedPaths = ['/profile','/dashboard','/admin'];
  if(protectedPaths.includes(path) && !token){ location.replace('/signIn'); return; }

  // ------- SignIn -------
  const fIn = document.getElementById('formSignIn');
  if (fIn){
    fIn.addEventListener('submit', async (e)=>{
      e.preventDefault();

      // IMPORTANTE: leer por ID (o usa name en el HTML y fIn.elements['email'])
      const emailEl = document.getElementById('email');
      const passEl  = document.getElementById('password');
      const email   = emailEl?.value?.trim() || '';
      const password= passEl?.value || '';

      if(!email || !password){ M?.toast?.({html:'Completa email y password'}); return; }

      try{
        const res = await API.signIn({ email, password });

        if(!res.ok){
          const j = await res.json().catch(()=>({ message:'Error' }));
          const msg = res.status === 401 ? 'Credenciales inválidas' : (j.message || `Error ${res.status}`);
          M?.toast?.({html: msg});
          return;
        }

        const data  = await res.json();
        const tok   = data.token || data.accessToken;
        if(!tok){ M?.toast?.({html:'No se recibió token'}); return; }

        saveToken(tok);
        const roles = parseJwt(tok)?.roles || [];
        location.replace(roles.includes('admin') ? '/admin' : '/dashboard');
      }catch(err){
        console.error('signIn error:', err);
        M?.toast?.({html:'Error de red'});
      }
    });
  }

  // ------- SignUp -------
  const fUp = document.getElementById('formSignUp');
  if (fUp){
    fUp.addEventListener('submit', async (e)=>{
      e.preventDefault();

      // leer por ID (o por name con fUp.elements['campo'])
      const body = {
        name:        document.getElementById('name')?.value?.trim() || '',
        lastName:    document.getElementById('lastName')?.value?.trim() || '',
        phoneNumber: document.getElementById('phoneNumber')?.value?.trim() || '',
        birthdate:   document.getElementById('birthdate')?.value || '',
        email:       document.getElementById('email')?.value?.trim() || '',
        password:    document.getElementById('password')?.value || '',
        url_profile: document.getElementById('url_profile')?.value?.trim() || '',
        address:     document.getElementById('address')?.value?.trim() || ''
      };

      if(!body.email || !body.password){ M?.toast?.({html:'Email y password son obligatorios'}); return; }

      try{
        const res = await API.signUp(body);
        if(res.ok){
          M?.toast?.({html:'Cuenta creada. Inicia sesión.'});
          location.replace('/signIn');
        }else{
          const j = await res.json().catch(()=>({}));
          M?.toast?.({html: j.message || 'Error en registro'});
        }
      }catch(err){
        console.error('signUp error:', err);
        M?.toast?.({html:'Error de red'});
      }
    });
  }

  // ------- Profile -------
  if(path === '/profile' && token){
    const r = await API.me();
    if(r.status === 401){ clearToken(); location.replace('/signIn'); return; }
    const me = await r.json();
    // rellenar elementos de la vista (con comprobaciones)
    const imgEl = document.getElementById('profileImg');
    if (imgEl) imgEl.src = me.url_profile || imgEl.src;
    const nameEl = document.getElementById('profileName');
    if (nameEl) nameEl.textContent = `${me.name || ''} ${me.lastName || ''}`.trim();
    const emailEl = document.getElementById('profileEmail');
    if (emailEl) emailEl.textContent = me.email || '';
    const rolesEl = document.getElementById('profileRoles');
    if (rolesEl) rolesEl.textContent = (me.roles||[]).map(x=>x.name||x).join(', ');
    const phoneEl = document.getElementById('profilePhone');
    if (phoneEl) phoneEl.textContent = me.phoneNumber || '-';
    const addressEl = document.getElementById('profileAddress');
    if (addressEl) addressEl.textContent = me.address || '-';

    const birthEl = document.getElementById('profileBirth');
    const ageEl = document.getElementById('profileAge');
    if (me.birthdate) {
      const d = new Date(me.birthdate);
      if (birthEl) birthEl.textContent = d.toLocaleDateString();
      if (ageEl) {
        const age = new Date(Date.now() - d.getTime()).getUTCFullYear() - 1970;
        ageEl.textContent = age;
      }
    } else {
      if (birthEl) birthEl.textContent = '-';
      if (ageEl) ageEl.textContent = '-';
    }
    }

  // ------- Dashboard (common) -------
  if(path === '/dashboard' && token){
    const r = await API.me();
    if(r.status === 401){ clearToken(); location.replace('/signIn'); return; }
    const me = await r.json();

    const heroTitle = document.getElementById('heroTitle');
    const heroSubtitle = document.getElementById('heroSubtitle');
    const heroRoles = document.getElementById('heroRoles');
    const actionsDiv = document.getElementById('dashboardActions');

    if (heroTitle) heroTitle.textContent = `¡Bienvenido, ${[me.name, me.lastName].filter(Boolean).join(' ')}`;
    if (heroSubtitle) heroSubtitle.textContent = `Has iniciado sesión como ${(me.roles||[]).map(x=>x.name||x).join(', ')}`;
    if (heroRoles) heroRoles.innerHTML = (me.roles||[]).map(r=>`<span class="chip">${r.name||r}</span>`).join(' ');

    if (actionsDiv) {
      let html = '';
      if ((me.roles||[]).map(x=>x.name||x).includes('admin')) {
        html += '<a href="/admin" class="btn red" style="margin-right:8px">Ir al panel admin</a>';
      }
      html += '<a href="/profile" class="btn">Ver perfil</a>';
      actionsDiv.innerHTML = html;
    }
  }

  // ------- Admin page -------
  if(path === '/admin' && token){
    const roles = parseJwt(token)?.roles || [];
    if(!roles.includes('admin')){ location.replace('/403'); return; }

    // rellenar hero con info del usuario
    const rme = await API.me();
    if(rme.status === 401){ clearToken(); location.replace('/signIn'); return; }
    const me = await rme.json();
    const heroTitle = document.getElementById('heroTitle');
    const heroSubtitle = document.getElementById('heroSubtitle');
    const heroRoles = document.getElementById('heroRoles');
    const actionsDiv = document.getElementById('dashboardActions');
    if (heroTitle) heroTitle.textContent = `Panel Admin — ${[me.name, me.lastName].filter(Boolean).join(' ')}`;
    if (heroSubtitle) heroSubtitle.textContent = `Accediendo con roles: ${(me.roles||[]).map(x=>x.name||x).join(', ')}`;
    if (heroRoles) heroRoles.innerHTML = (me.roles||[]).map(r=>`<span class="chip">${r.name||r}</span>`).join(' ');
    if (actionsDiv) actionsDiv.innerHTML = '<a href="/profile" class="btn">Ver perfil</a>';

    // cargar lista de usuarios
    const r = await API.users();
    if(r.status === 403){ location.replace('/403'); return; }
    const list = await r.json();
    const tbody = document.getElementById('usersTbody');
    if (tbody) {
      tbody.innerHTML = list.map(u=>{
        const rnames  = (u.roles||[]).map(x=>x.name||x).join(', ');
        const created = u.createdAt ? new Date(u.createdAt).toLocaleString() : '';
        return `<tr><td>${u.name||''} ${u.lastName||''}</td><td>${u.email}</td><td>${rnames}</td><td>${created}</td></tr>`;
      }).join('');
    }
  }
});
