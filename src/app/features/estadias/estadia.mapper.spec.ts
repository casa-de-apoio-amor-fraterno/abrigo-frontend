import { paraHistoricoModel as paraHistoricoEmprestimo } from '../emprestimos/emprestimo.mapper';
import { paraHistoricoModel as paraHistoricoEstadia } from './estadia.mapper';

describe('autor no histórico', () => {
  const registro = {
    id: 1,
    id_usuario: 3,
    nome_usuario: 'Usuário antigo',
    tipo: 'Inclusão',
    observacao: '',
    data_cadastro: '2020-01-01T00:00:00',
  };

  it('usa o nome enviado pela API', () => {
    expect(paraHistoricoEstadia({ ...registro, id_estadia: 1 }).nomeUsuario).toBe('Usuário antigo');
    expect(paraHistoricoEmprestimo({ ...registro, id_emprestimo: 1 }).nomeUsuario).toBe(
      'Usuário antigo',
    );
  });
});
