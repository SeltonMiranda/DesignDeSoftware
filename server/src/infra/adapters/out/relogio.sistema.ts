import type { IRelogio } from '../../../ports/out/relogio.js';

export class RelogioSistema implements IRelogio {
    agora(): Date {
        return new Date();
    }
}
