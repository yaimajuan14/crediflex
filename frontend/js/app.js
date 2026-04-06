function getToken(){
  return localStorage.getItem("token");
}

function getUser(){
  const user = localStorage.getItem("user");
  return user ? JSON.parse(user) : null;
}

function isLoggedIn(){
  return !!getToken() && !!getUser();
}

function getBasePath(){
  const path = window.location.pathname;

  if(path.includes("/funcionario/") || path.includes("/cliente/") || path.includes("/usuario/")){
    return "../";
  }

  return "";
}

function logout(){
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = getBasePath() + "login.html";
}

function getRoleType(){
  const user = getUser();

  if(!user) return "visitante";

  if(user.role === "funcionario" || user.role === "admin"){
    return "funcionario";
  }

  if(user.role === "cliente"){
    return "cliente";
  }

  return "visitante";
}

function renderNavbar(){
  const navLinks = document.getElementById("navLinks");
  const navRight = document.getElementById("navRight");

  if(!navLinks || !navRight) return;

  const base = getBasePath();
  const roleType = getRoleType();
  const logged = isLoggedIn();

  let links = `
    <a href="${base}index.html">Início</a>
  `;

  if(!logged){
    links += `
      <a href="${base}index.html#sobre">Sobre</a>
      <a href="${base}index.html#como-funciona">Como funciona</a>
    `;
  }

  if(roleType === "cliente"){
    links += `
      <a href="${base}cliente/cliente.html">Meu empréstimo</a>
      <a href="${base}cliente/contrato.html">Contrato</a>
    `;
  }

  if(roleType === "funcionario"){
    links += `
      <a href="${base}funcionario/painel.html">Dashboard</a>
      <a href="${base}funcionario/clientes.html">Clientes</a>
      <a href="${base}funcionario/emprestimos.html">Empréstimos</a>
      <a href="${base}funcionario/cobranca.html">Cobrança</a>
      <a href="${base}funcionario/perfil-cliente.html">Perfil do cliente</a>
    `;
  }

  navLinks.innerHTML = links;

  if(!logged){
    navRight.innerHTML = `
      <a class="btn-primary" href="${base}login.html">Entrar</a>
    `;
  }else{
    navRight.innerHTML = `
      <div class="account-dropdown">
        <button class="btn-primary account-toggle" onclick="toggleAccountMenu()">Conta</button>
        <div class="account-dropdown-menu hidden" id="accountDropdownMenu">
          <a href="${base}funcionario/conta.html">Ver perfil</a>
          <button onclick="logout()">Sair</button>
        </div>
      </div>
    `;
  }

  marcarLinkActivo();
}

function toggleAccountMenu(){
  const menu = document.getElementById("accountDropdownMenu");
  if(!menu) return;
  menu.classList.toggle("hidden");
}

document.addEventListener("click", function(e){
  const dropdown = document.querySelector(".account-dropdown");
  const menu = document.getElementById("accountDropdownMenu");

  if(!dropdown || !menu) return;

  if(!dropdown.contains(e.target)){
    menu.classList.add("hidden");
  }
});

function toggleSection(sectionId, button){
  const section = document.getElementById(sectionId);
  if(!section) return;

  const hidden = section.classList.contains("hidden");

  if(hidden){
    section.classList.remove("hidden");
    if(button) button.innerText = "Fechar";
    section.scrollIntoView({ behavior:"smooth", block:"start" });
  }else{
    section.classList.add("hidden");
    if(button) button.innerText = "Abrir";
  }
}

function getStatusClass(status){
  if(status === "pago") return "status-pago";
  if(status === "atrasado") return "status-atrasado";
  return "status-pendente";
}

function marcarLinkActivo(){
  const links = document.querySelectorAll(".nav-links a");
  const currentPath = window.location.pathname;

  links.forEach(link=>{
    const linkPath = new URL(link.href, window.location.origin).pathname;
    if(linkPath === currentPath){
      link.classList.add("active");
    }
  });
}

function aplicarMascaraCPF(valor){
  valor = valor.replace(/\D/g, "");
  valor = valor.replace(/(\d{3})(\d)/, "$1.$2");
  valor = valor.replace(/(\d{3})(\d)/, "$1.$2");
  valor = valor.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  return valor;
}

function aplicarMascaraCNPJ(valor){
  valor = valor.replace(/\D/g, "");
  // Limitar a 14 dígitos máximo
  valor = valor.substring(0, 14);
  valor = valor.replace(/^(\d{2})(\d)/, "$1.$2");
  valor = valor.replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3");
  valor = valor.replace(/\.(\d{3})(\d)/, ".$1/$2");
  valor = valor.replace(/(\d{4})(\d)/, "$1-$2");
  return valor;
}

function aplicarMascaraTelefone(valor){
  valor = valor.replace(/\D/g, "");

  if(valor.length > 10){
    valor = valor.replace(/^(\d{2})(\d{5})(\d{4}).*/, "($1) $2-$3");
  }else{
    valor = valor.replace(/^(\d{2})(\d{4})(\d{4}).*/, "($1) $2-$3");
  }

  return valor;
}

function enableEnterKeySubmit() {
  document.querySelectorAll('input').forEach((input) => {
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      if (event.target.tagName.toLowerCase() === 'textarea') return;

      // Si está dentro de un <form>, dejar que el comportamiento predeterminado procese el submit.
      if (event.target.closest('form')) return;

      const searchBox = event.target.closest('.search-box');
      if (searchBox) {
        const btn = searchBox.querySelector('button, .search-btn');
        if (btn) {
          btn.click();
          event.preventDefault();
          return;
        }
      }

      const uiContainer = event.target.closest('.login-card, .page-header-box, .section-box, .form-grid, .form-box');
      if (uiContainer) {
        const btn = uiContainer.querySelector('button.btn-primary');
        if (btn) {
          btn.click();
          event.preventDefault();
          return;
        }
      }

      const globalBtn = document.querySelector('button.btn-primary, input[type=submit]');
      if (globalBtn) {
        globalBtn.click();
        event.preventDefault();
      }
    });
  });
}

document.addEventListener('DOMContentLoaded', enableEnterKeySubmit);
