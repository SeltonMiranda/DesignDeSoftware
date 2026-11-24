import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { consultarEncomenda, listarEncomendas } from './api';
import type { DetalheEncomenda, Filtros, Pagina } from './api';
import { Cadastro } from './Cadastro';
import { PRIORIDADES, SITUACOES, formatarData } from './rotulos';

const SEM_FILTROS: Filtros = { prioridade: '', situacao: '', dataInicio: '', dataFim: '' };

export function App() {
    const [rascunho, setRascunho] = useState<Filtros>(SEM_FILTROS);
    const [filtros, setFiltros] = useState<Filtros>(SEM_FILTROS);
    const [pagina, setPagina] = useState(1);
    const [dados, setDados] = useState<Pagina | null>(null);
    const [erro, setErro] = useState<string | null>(null);
    const [carregando, setCarregando] = useState(false);
    const [aberto, setAberto] = useState<string | null>(null);
    const [aba, setAba] = useState<'lista' | 'nova'>('lista');

    const carregar = useCallback(async () => {
        setCarregando(true);
        setErro(null);
        try {
            setDados(await listarEncomendas(filtros, pagina));
        } catch (e) {
            setDados(null);
            setErro(e instanceof Error ? e.message : 'Erro inesperado.');
        } finally {
            setCarregando(false);
        }
    }, [filtros, pagina]);

    useEffect(() => {
        void carregar();
    }, [carregar]);

    function aplicar(e: FormEvent) {
        e.preventDefault();
        setPagina(1);
        setFiltros(rascunho);
    }

    function limpar() {
        setRascunho(SEM_FILTROS);
        setPagina(1);
        setFiltros(SEM_FILTROS);
    }

    const campo = (k: keyof Filtros, v: string) => setRascunho((r) => ({ ...r, [k]: v }));

    return (
        <main>
            <header>
                <h1>Entregas internas</h1>
                <p>Encomendas ordenadas por prioridade e, em empate, da mais antiga para a mais recente.</p>
                <nav className="abas" aria-label="Seções">
                    <button className={aba === 'lista' ? 'ativa' : ''} onClick={() => setAba('lista')}>Encomendas</button>
                    <button className={aba === 'nova' ? 'ativa' : ''} onClick={() => setAba('nova')}>Nova encomenda</button>
                </nav>
            </header>

            {aba === 'nova' && <Cadastro aoCadastrar={() => { setPagina(1); void carregar(); }} />}
            {aba === 'lista' && <>

            <form className="filtros" onSubmit={aplicar}>
                <label>
                    Prioridade
                    <select value={rascunho.prioridade} onChange={(e) => campo('prioridade', e.target.value)}>
                        <option value="">Todas</option>
                        {Object.entries(PRIORIDADES).map(([v, r]) => (
                            <option key={v} value={v}>{r}</option>
                        ))}
                    </select>
                </label>
                <label>
                    Situação
                    <select value={rascunho.situacao} onChange={(e) => campo('situacao', e.target.value)}>
                        <option value="">Todas</option>
                        {Object.entries(SITUACOES).map(([v, r]) => (
                            <option key={v} value={v}>{r}</option>
                        ))}
                    </select>
                </label>
                <label>
                    Criada desde
                    <input type="date" value={rascunho.dataInicio} onChange={(e) => campo('dataInicio', e.target.value)} />
                </label>
                <label>
                    Criada até
                    <input type="date" value={rascunho.dataFim} onChange={(e) => campo('dataFim', e.target.value)} />
                </label>
                <div className="acoes">
                    <button type="submit">Filtrar</button>
                    <button type="button" className="secundario" onClick={limpar}>Limpar</button>
                </div>
            </form>

            {erro && <p role="alert" className="erro">{erro}</p>}

            {dados && (
                <>
                    <p className="resumo" aria-live="polite">
                        {dados.total === 0
                            ? 'Nenhuma encomenda encontrada.'
                            : `${dados.total} ${dados.total === 1 ? 'encomenda' : 'encomendas'} — página ${dados.pagina} de ${dados.totalPaginas}`}
                        {carregando && ' (atualizando…)'}
                    </p>
                    {dados.itens.length > 0 && (
                        <div className="tabela-wrap">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Código</th>
                                        <th>Situação</th>
                                        <th>Prioridade</th>
                                        <th>Remetente → Destinatário</th>
                                        <th>Criada em</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {dados.itens.map((e) => (
                                        <tr key={e.codigoRastreio}>
                                            <td>
                                                <button className="link" onClick={() => setAberto(e.codigoRastreio)}>
                                                    {e.codigoRastreio}
                                                </button>
                                            </td>
                                            <td><span className={`tag sit-${e.situacao}`}>{SITUACOES[e.situacao]}</span></td>
                                            <td><span className={`tag pri-${e.prioridade}`}>{PRIORIDADES[e.prioridade]}</span></td>
                                            <td>{e.nomeRemetente} → {e.nomeDestinatario}</td>
                                            <td>{formatarData(e.criadoEm)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    {dados.totalPaginas > 1 && (
                        <nav className="paginacao" aria-label="Paginação">
                            <button disabled={pagina <= 1 || carregando} onClick={() => setPagina(pagina - 1)}>Anterior</button>
                            <span>{dados.pagina} / {dados.totalPaginas}</span>
                            <button disabled={pagina >= dados.totalPaginas || carregando} onClick={() => setPagina(pagina + 1)}>Próxima</button>
                        </nav>
                    )}
                </>
            )}
            {!dados && !erro && carregando && <p className="resumo">Carregando…</p>}

            </>}

            {aberto && <Detalhe codigo={aberto} aoFechar={() => setAberto(null)} />}
        </main>
    );
}

function Detalhe({ codigo, aoFechar }: { codigo: string; aoFechar: () => void }) {
    const [e, setE] = useState<DetalheEncomenda | null>(null);
    const [erro, setErro] = useState<string | null>(null);

    useEffect(() => {
        let ativo = true;
        consultarEncomenda(codigo)
            .then((d) => ativo && setE(d))
            .catch((x) => ativo && setErro(x instanceof Error ? x.message : 'Erro inesperado.'));
        return () => {
            ativo = false;
        };
    }, [codigo]);

    useEffect(() => {
        const fechar = (ev: KeyboardEvent) => ev.key === 'Escape' && aoFechar();
        window.addEventListener('keydown', fechar);
        return () => window.removeEventListener('keydown', fechar);
    }, [aoFechar]);

    const local = (l: DetalheEncomenda['localRemetente']) => `${l.campus} · ${l.predio} · ${l.sala}`;

    return (
        <div className="fundo" onClick={aoFechar}>
            <aside role="dialog" aria-modal="true" aria-label={`Encomenda ${codigo}`} onClick={(ev) => ev.stopPropagation()}>
                <button className="fechar" onClick={aoFechar} aria-label="Fechar">×</button>
                <h2>{codigo}</h2>
                {erro && <p role="alert" className="erro">{erro}</p>}
                {!e && !erro && <p>Carregando…</p>}
                {e && (
                    <>
                        <p>
                            <span className={`tag sit-${e.situacao}`}>{SITUACOES[e.situacao]}</span>{' '}
                            <span className={`tag pri-${e.prioridade}`}>Prioridade {PRIORIDADES[e.prioridade].toLowerCase()}</span>
                        </p>
                        <dl>
                            <dt>Remetente</dt><dd>{e.nomeRemetente}<br /><small>{local(e.localRemetente)}</small></dd>
                            <dt>Destinatário</dt><dd>{e.nomeDestinatario}<br /><small>{local(e.localDestinatario)}</small></dd>
                            <dt>E-mail</dt><dd>{e.emailDestinatario}</dd>
                            <dt>Conteúdo</dt><dd>{e.conteudo} — {e.descricao} ({e.pesoKg} kg)</dd>
                            <dt>Criada em</dt><dd>{formatarData(e.criadoEm)}</dd>
                            <dt>Atualizada em</dt><dd>{formatarData(e.atualizadoEm)}</dd>
                        </dl>
                        <h3>Histórico de movimentação</h3>
                        <ol className="historico">
                            {e.historicoMovimentacao.map((m) => (
                                <li key={m.situacao + m.ocorridoEm}>
                                    <strong>{SITUACOES[m.situacao]}</strong> — {formatarData(m.ocorridoEm)}
                                    {m.motivoCancelamento && <><br /><small>Motivo: {m.motivoCancelamento}</small></>}
                                </li>
                            ))}
                        </ol>
                    </>
                )}
            </aside>
        </div>
    );
}
