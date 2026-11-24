import type { Prioridade, Situacao } from './api';

export const SITUACOES: Record<Situacao, string> = {
    AGUARDANDO_COLETA: 'Aguardando coleta',
    EM_TRANSITO: 'Em trânsito',
    ENTREGUE: 'Entregue',
    CANCELADA: 'Cancelada',
};

export const PRIORIDADES: Record<Prioridade, string> = {
    alta: 'Alta',
    media: 'Média',
    baixa: 'Baixa',
};

export const formatarData = (iso: string): string =>
    new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
