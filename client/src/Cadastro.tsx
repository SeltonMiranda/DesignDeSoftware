import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { cadastrarEncomenda, listarLocais } from './api';
import type { EncomendaCadastrada, Local, NovaEncomenda } from './api';
import { PRIORIDADES } from './rotulos';

const VAZIO = {
    nomeRemetente: '',
    localRemetenteId: '',
    nomeDestinatario: '',
    localDestinatarioId: '',
    emailDestinatario: '',
    pesoKg: '',
    conteudo: 'documento',
    prioridade: 'media',
    descricao: '',
};

const rotuloLocal = (l: Local) => `${l.campus} · ${l.predio} · ${l.sala}`;

export function Cadastro({ aoCadastrar }: { aoCadastrar: () => void }) {
    const [f, setF] = useState(VAZIO);
    const [locais, setLocais] = useState<Local[]>([]);
    const [erro, setErro] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);
    const [criada, setCriada] = useState<EncomendaCadastrada | null>(null);

    useEffect(() => {
        listarLocais()
            .then(setLocais)
            .catch((e) => setErro(e instanceof Error ? e.message : 'Erro ao carregar os locais.'));
    }, []);

    const set = (k: keyof typeof VAZIO, v: string) => setF((x) => ({ ...x, [k]: v }));

    async function enviar(ev: FormEvent) {
        ev.preventDefault();
        setErro(null);
        setCriada(null);
        setEnviando(true);
        const dados: NovaEncomenda = {
            nomeRemetente: f.nomeRemetente.trim(),
            localRemetenteId: Number(f.localRemetenteId),
            nomeDestinatario: f.nomeDestinatario.trim(),
            localDestinatarioId: Number(f.localDestinatarioId),
            emailDestinatario: f.emailDestinatario.trim(),
            pesoKg: Number(f.pesoKg.replace(',', '.')),
            conteudo: f.conteudo as NovaEncomenda['conteudo'],
            prioridade: f.prioridade as NovaEncomenda['prioridade'],
            ...(f.descricao.trim() ? { descricao: f.descricao.trim() } : {}),
        };
        try {
            setCriada(await cadastrarEncomenda(dados));
            setF(VAZIO);
            aoCadastrar();
        } catch (e) {
            setErro(e instanceof Error ? e.message : 'Erro inesperado.');
        } finally {
            setEnviando(false);
        }
    }

    const seletorLocal = (k: 'localRemetenteId' | 'localDestinatarioId') => (
        <select required value={f[k]} onChange={(e) => set(k, e.target.value)}>
            <option value="">Selecione…</option>
            {locais.map((l) => (
                <option key={l.id} value={l.id}>{rotuloLocal(l)}</option>
            ))}
        </select>
    );

    return (
        <form className="cadastro" onSubmit={enviar}>
            <fieldset>
                <legend>Remetente</legend>
                <label>Nome<input required maxLength={120} value={f.nomeRemetente} onChange={(e) => set('nomeRemetente', e.target.value)} /></label>
                <label>Local de coleta{seletorLocal('localRemetenteId')}</label>
            </fieldset>
            <fieldset>
                <legend>Destinatário</legend>
                <label>Nome<input required maxLength={120} value={f.nomeDestinatario} onChange={(e) => set('nomeDestinatario', e.target.value)} /></label>
                <label>Local de entrega{seletorLocal('localDestinatarioId')}</label>
                <label>E-mail para notificação<input required type="email" value={f.emailDestinatario} onChange={(e) => set('emailDestinatario', e.target.value)} /></label>
            </fieldset>
            <fieldset>
                <legend>Encomenda</legend>
                <label>Conteúdo
                    <select value={f.conteudo} onChange={(e) => set('conteudo', e.target.value)}>
                        <option value="documento">Documento</option>
                        <option value="volume">Volume</option>
                    </select>
                </label>
                <label>Peso (kg, até 30)<input required inputMode="decimal" value={f.pesoKg} onChange={(e) => set('pesoKg', e.target.value)} /></label>
                <label>Prioridade
                    <select value={f.prioridade} onChange={(e) => set('prioridade', e.target.value)}>
                        {Object.entries(PRIORIDADES).map(([v, r]) => (
                            <option key={v} value={v}>{r}</option>
                        ))}
                    </select>
                </label>
                <label className="larga">Descrição (opcional)<input maxLength={255} value={f.descricao} onChange={(e) => set('descricao', e.target.value)} /></label>
            </fieldset>

            {erro && <p role="alert" className="erro">{erro}</p>}
            {criada && (
                <p role="status" className="sucesso">
                    Encomenda cadastrada. Código de rastreio: <code>{criada.codigoRastreio}</code>
                </p>
            )}
            <button type="submit" disabled={enviando}>{enviando ? 'Cadastrando…' : 'Cadastrar encomenda'}</button>
        </form>
    );
}
