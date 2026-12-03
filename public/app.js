// Utilidades compartilhadas entre as páginas

// ---------- Cabeçalho e rodapé (iguais em todas as páginas) ----------

const ICONES = {
  inicio: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  salas: '<path d="M13 4h3a2 2 0 0 1 2 2v14"/><path d="M2 20h3M13 20h9M10 12v.01"/><path d="M13 4.56v16.16a1 1 0 0 1-1.24.97L5 20V5.56a2 2 0 0 1 1.52-1.94l4-1A2 2 0 0 1 13 4.56Z"/>',
  computadores: '<path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/>',
  projetos: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z"/>',
  marketing: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  relatorio: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'
};

const icone = nome => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONES[nome]}</svg>`;

// Serviços que os professores usam (o hub da página inicial usa a mesma lista)
const SERVICOS = [
  { id: 'salas', nome: 'Salas', titulo: 'Sala de atendimento', link: 'salas.html', descricao: 'Reserve uma sala para conversar com estudante e responsável.' },
  { id: 'computadores', nome: 'Computadores', titulo: 'Computadores', link: 'computadores.html', descricao: 'Reserve computadores para a sua aula, com a disponibilidade na hora.' },
  { id: 'projetos', nome: 'Projetos', titulo: 'Projetos com tecnologia', link: 'projetos.html', descricao: 'Conte uma ideia de projeto e receba ajuda para escolher as ferramentas.' },
  { id: 'marketing', nome: 'Marketing', titulo: 'Avisar o marketing', link: 'marketing.html', descricao: 'Vai acontecer algo legal na sua turma? Avise para o marketing registrar.' }
];

function montarTopo(pagina) {
  const topo = document.querySelector('header.topo');
  topo.innerHTML = `
    <div class="topo-inner">
      <a class="marca" href="index.html" aria-label="Colégio Marista Birigui – início">
        <img src="img/logo-horizontal-branca.png" alt="Colégio Marista Birigui" />
      </a>
      <nav class="abas" aria-label="Serviços">
        ${SERVICOS.map(s => `<a href="${s.link}"${s.id === pagina ? ' class="ativo" aria-current="page"' : ''}>${icone(s.id)}<span>${s.nome}</span></a>`).join('')}
      </nav>
      <a class="btn-restrito${pagina === 'relatorio' ? ' ativo' : ''}" href="secretaria.html" title="Relatório (área restrita)">${icone('relatorio')}<span>Relatório</span></a>
    </div>`;
}

function montarRodape() {
  document.querySelector('footer.rodape').innerHTML = `
    <div class="rodape-inner">
      <img src="img/logo-horizontal-azul.png" alt="Colégio Marista Birigui" />
      <span>FEITO POR LUCAS PUERTAS</span>
    </div>`;
}

// Rola suavemente até o próximo passo do formulário
function irPara(el) {
  if (!el) return;
  const topo = document.querySelector('header.topo');
  const y = el.getBoundingClientRect().top + window.scrollY - (topo ? topo.offsetHeight : 0) - 16;
  window.scrollTo({ top: y, behavior: 'smooth' });
}

// Senha das páginas do relatório (secretaria e projetos). Fica no navegador:
// afasta curiosos, mas quem abrir o código-fonte consegue vê-la.
const SENHA_RELATORIO = 'M@rista2026';

function relatorioLiberado() {
  try { return sessionStorage.getItem('relatorio_auth') === '1'; } catch { return false; }
}

// Mostra a tela de senha (#tela-senha) até a pessoa acertar; depois chama aoLiberar
function protegerRelatorio(aoLiberar) {
  const tela = document.getElementById('tela-senha');
  const campo = document.getElementById('input-senha');
  const erro = document.getElementById('senha-erro');
  const entrar = () => {
    if (campo.value === SENHA_RELATORIO) {
      try { sessionStorage.setItem('relatorio_auth', '1'); } catch {}
      tela.classList.remove('visivel');
      aoLiberar();
    } else {
      erro.style.display = 'block';
      campo.value = '';
      campo.focus();
    }
  };
  document.getElementById('btn-entrar').addEventListener('click', entrar);
  campo.addEventListener('keydown', e => { if (e.key === 'Enter') entrar(); });

  if (relatorioLiberado()) {
    aoLiberar();
  } else {
    tela.classList.add('visivel');
    campo.focus();
  }
}

function hojeISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatarData(dataISO, opcoes = { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }) {
  const [y, m, d] = dataISO.split('-');
  return new Date(Number(y), Number(m) - 1, Number(d)).toLocaleDateString('pt-BR', opcoes);
}

// "sexta-feira, 4 de dezembro" -> "Sexta-feira, 4 de dezembro"
const maiuscula = s => (s ? s[0].toUpperCase() + s.slice(1) : s);

// "2026-11-20T14:30" -> "sexta-feira, 20 de novembro às 14:30"
function formatarDataHora(valor) {
  const [data, hora] = String(valor || '').split('T');
  if (!data) return '';
  return formatarData(data, { weekday: 'long', day: '2-digit', month: 'long' }) + (hora ? ` às ${hora.slice(0, 5)}` : '');
}

function escHtml(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Mostra uma mensagem (.mensagem) com o texto informado
function mostrarMensagem(id, texto) {
  const el = document.getElementById(id);
  el.querySelector('span').textContent = texto;
  el.classList.add('visivel');
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function ocultarMensagens() {
  document.querySelectorAll('.mensagem').forEach(m => m.classList.remove('visivel'));
}

// Desenha os horários agrupados em Manhã / Tarde
function desenharTurnos(container, horarios, criarChip) {
  const turnos = [
    { nome: 'Manhã', itens: horarios.filter(h => h < '12:00') },
    { nome: 'Tarde', itens: horarios.filter(h => h >= '12:00') }
  ];
  container.innerHTML = '';
  turnos.filter(t => t.itens.length).forEach(t => {
    const bloco = document.createElement('div');
    bloco.className = 'turno';
    bloco.innerHTML = `<div class="turno-nome">${t.nome}</div>`;
    const grid = document.createElement('div');
    grid.className = 'horarios-grid';
    t.itens.forEach(h => grid.appendChild(criarChip(h)));
    bloco.appendChild(grid);
    container.appendChild(bloco);
  });
}
