// Agenda do marketing: professores avisam atividades que vão acontecer na escola
// e a equipe de marketing vê tudo no relatório para planejar a cobertura.
const crypto = require('crypto');

const STATUS = ['novo', 'cobrir', 'nao_cobrir'];
const REGEX_DATA = /^\d{4}-\d{2}-\d{2}$/;
const REGEX_HORARIO = /^([01]\d|2[0-3]):[0-5]\d$/;

const texto = (v, max = 3000) => (v === undefined || v === null ? '' : String(v)).trim().slice(0, max);

// Data de hoje no fuso de Brasília (o servidor do Render roda em UTC)
const hojeBrasil = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());

// Evita que um erro dentro de uma rota assíncrona derrube o servidor
const rota = fn => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.status(500).json({ erro: 'Erro interno. Tente novamente.' });
  }
};

async function criarTabelaMarketing(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS marketing_atividades (
      id SERIAL PRIMARY KEY,
      grupo TEXT NOT NULL,
      professor TEXT NOT NULL,
      contato TEXT,
      turma TEXT,
      atividade TEXT NOT NULL,
      tipo TEXT,
      descricao TEXT,
      local TEXT NOT NULL,
      local_detalhe TEXT,
      data TEXT NOT NULL,
      horario_inicio TEXT NOT NULL,
      horario_fim TEXT,
      observacao TEXT,
      status TEXT NOT NULL DEFAULT 'novo',
      nota TEXT,
      criado_em TIMESTAMP DEFAULT NOW()
    )
  `);
}

function registrarRotasMarketing(app, pool) {

  // Professor avisa uma atividade (pode ter várias datas: uma linha por data, todas no mesmo grupo)
  app.post('/api/marketing', rota(async (req, res) => {
    const b = req.body || {};
    const dados = {
      professor: texto(b.professor, 150),
      contato: texto(b.contato, 150),
      turma: texto(b.turma, 100),
      atividade: texto(b.atividade, 200),
      tipo: texto(b.tipo, 60),
      descricao: texto(b.descricao),
      local: texto(b.local, 80),
      local_detalhe: texto(b.local_detalhe, 150),
      horario_inicio: texto(b.horario_inicio, 5),
      horario_fim: texto(b.horario_fim, 5),
      observacao: texto(b.observacao)
    };
    const datas = [...new Set(Array.isArray(b.datas) ? b.datas.map(d => texto(d, 10)) : [])];

    if (!dados.professor || !dados.atividade || !dados.local || !dados.horario_inicio || datas.length === 0) {
      return res.status(400).json({ erro: 'Preencha seu nome, a atividade, o local, a data e o horário.' });
    }
    if (datas.length > 30 || datas.some(d => !REGEX_DATA.test(d))) {
      return res.status(400).json({ erro: 'Datas inválidas (no máximo 30).' });
    }
    if (datas.some(d => d < hojeBrasil())) {
      return res.status(400).json({ erro: 'Uma das datas já passou.' });
    }
    if (!REGEX_HORARIO.test(dados.horario_inicio) || (dados.horario_fim && (!REGEX_HORARIO.test(dados.horario_fim) || dados.horario_fim <= dados.horario_inicio))) {
      return res.status(400).json({ erro: 'Horário inválido: o fim precisa ser depois do início.' });
    }

    const grupo = crypto.randomBytes(8).toString('hex');
    const campos = Object.keys(dados);
    for (const data of datas.sort()) {
      await pool.query(
        `INSERT INTO marketing_atividades (grupo, data, ${campos.join(', ')}) VALUES ($1, $2, ${campos.map((_, i) => '$' + (i + 3)).join(', ')})`,
        [grupo, data, ...campos.map(c => dados[c] || null)]
      );
    }
    res.status(201).json({ ok: true, datas: datas.length });
  }));

  // Relatório: atividades entre duas datas
  app.get('/api/marketing', rota(async (req, res) => {
    const de = texto(req.query.de, 10);
    const ate = texto(req.query.ate, 10);
    if (!REGEX_DATA.test(de) || !REGEX_DATA.test(ate)) {
      return res.status(400).json({ erro: 'Informe o período (de e até).' });
    }
    const r = await pool.query(
      'SELECT * FROM marketing_atividades WHERE data >= $1 AND data <= $2 ORDER BY data ASC, horario_inicio ASC',
      [de, ate]
    );
    res.json(r.rows);
  }));

  // Marketing marca se vai cobrir e anota
  app.patch('/api/marketing/:id', rota(async (req, res) => {
    const b = req.body || {};
    const mudancas = {};
    if (b.status !== undefined) {
      if (!STATUS.includes(b.status)) return res.status(400).json({ erro: 'Status inválido.' });
      mudancas.status = b.status;
    }
    if (b.nota !== undefined) mudancas.nota = texto(b.nota);
    const campos = Object.keys(mudancas);
    if (campos.length === 0) return res.status(400).json({ erro: 'Nada para atualizar.' });

    const r = await pool.query(
      `UPDATE marketing_atividades SET ${campos.map((c, i) => `${c} = $${i + 2}`).join(', ')} WHERE id = $1`,
      [parseInt(req.params.id, 10) || 0, ...campos.map(c => mudancas[c])]
    );
    if (r.rowCount === 0) return res.status(404).json({ erro: 'Atividade não encontrada.' });
    res.json({ ok: true });
  }));

  app.delete('/api/marketing/:id', rota(async (req, res) => {
    const r = await pool.query('DELETE FROM marketing_atividades WHERE id = $1', [parseInt(req.params.id, 10) || 0]);
    if (r.rowCount === 0) return res.status(404).json({ erro: 'Atividade não encontrada.' });
    res.json({ ok: true });
  }));
}

module.exports = { criarTabelaMarketing, registrarRotasMarketing };
