import { Routes } from '@angular/router';

import { authGuard } from './core/auth/auth.guard';
import { perfilGuard } from './core/auth/perfil.guard';

// Rotas dos popups de cadastro/edição, usadas por mais de uma tela de fundo.
const popupsPessoas: Routes = [
  {
    path: 'novo',
    loadComponent: () =>
      import('./features/pessoas/cadastro/pessoa-cadastro-dialog.page').then(
        (m) => m.PessoaCadastroDialogPage
      )
  },
  {
    path: ':id/editar',
    loadComponent: () =>
      import('./features/pessoas/cadastro/pessoa-cadastro-dialog.page').then(
        (m) => m.PessoaCadastroDialogPage
      )
  }
];

const popupsEstadias: Routes = [
  {
    path: 'novo',
    loadComponent: () =>
      import('./features/estadias/cadastro/estadia-cadastro-dialog.page').then(
        (m) => m.EstadiaCadastroDialogPage
      )
  },
  {
    path: ':id/editar',
    loadComponent: () =>
      import('./features/estadias/cadastro/estadia-cadastro-dialog.page').then(
        (m) => m.EstadiaCadastroDialogPage
      )
  }
];

const popupsVoluntarios: Routes = [
  {
    path: 'novo',
    loadComponent: () =>
      import('./features/voluntarios/cadastro/voluntario-cadastro-dialog.page').then(
        (m) => m.VoluntarioCadastroDialogPage
      )
  },
  {
    path: ':id/editar',
    loadComponent: () =>
      import('./features/voluntarios/cadastro/voluntario-cadastro-dialog.page').then(
        (m) => m.VoluntarioCadastroDialogPage
      )
  }
];

const popupsEmprestimos: Routes = [
  {
    path: 'novo',
    loadComponent: () =>
      import('./features/emprestimos/cadastro/emprestimo-cadastro-dialog.page').then(
        (m) => m.EmprestimoCadastroDialogPage
      )
  },
  {
    path: ':id/editar',
    loadComponent: () =>
      import('./features/emprestimos/cadastro/emprestimo-cadastro-dialog.page').then(
        (m) => m.EmprestimoCadastroDialogPage
      )
  }
];

const popupsMateriais: Routes = [
  {
    path: 'novo',
    loadComponent: () =>
      import('./features/materiais/cadastro/material-cadastro-dialog.page').then(
        (m) => m.MaterialCadastroDialogPage
      )
  },
  {
    path: ':id/editar',
    loadComponent: () =>
      import('./features/materiais/cadastro/material-cadastro-dialog.page').then(
        (m) => m.MaterialCadastroDialogPage
      )
  }
];

// De outra tela, o popup abre em `/inicio/estadias/5/editar`, por exemplo, sem
// trocar o que está por trás (ver `porCima`).
const popupsDeTodos: Routes = [
  { path: 'pessoas', children: popupsPessoas },
  { path: 'estadias', children: popupsEstadias },
  { path: 'voluntarios', children: popupsVoluntarios },
  { path: 'emprestimos', children: popupsEmprestimos },
  { path: 'materiais', children: popupsMateriais }
];

export const routes: Routes = [
  {
    // Público — o endereço para passar a pacientes e acompanhantes.
    path: 'paciente',
    loadComponent: () =>
      import('./features/paciente/entrada/entrada-paciente.page').then((m) => m.EntradaPacientePage)
  },
  // Antiga tela de login, onde os pacientes também entravam: o endereço
  // salvo ou já divulgado continua valendo.
  { path: 'login', redirectTo: 'paciente' },
  {
    path: 'aviso/:motivo',
    loadComponent: () => import('./core/auth/aviso.page').then((m) => m.AvisoPage)
  },
  {
    // Público, sem authGuard — é assim que o paciente se auto-cadastra
    // pelo próprio celular (ver entrada-paciente.page).
    path: 'cadastro-paciente',
    loadComponent: () =>
      import('./features/solicitacoes-cadastro/publico/solicitacao-cadastro-publico.page').then(
        (m) => m.SolicitacaoCadastroPublicoPage
      )
  },
  {
    // Público, sem authGuard — a pessoa assina o contrato de comodato pelo
    // próprio celular via link + confirmação de CPF (ver
    // abrigo-backend, emprestimos/link_assinatura.py).
    path: 'assinar/:token',
    loadComponent: () =>
      import('./features/emprestimos/assinatura-publica/assinatura-publica.page').then(
        (m) => m.AssinaturaPublicaPage
      )
  },
  {
    // Aberto pela tela inicial do CAAF, que mostra só o popup por cima dela.
    path: 'popup',
    canActivate: [authGuard],
    loadComponent: () => import('./core/layout/popup/popup.page').then((m) => m.PopupPage),
    children: popupsDeTodos
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./core/layout/shell/shell.page').then((m) => m.ShellPage),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      {
        path: 'inicio',
        loadComponent: () => import('./core/layout/home/home.page').then((m) => m.HomePage),
        children: popupsDeTodos
      },
      {
        path: 'pessoas',
        loadComponent: () =>
          import('./features/pessoas/consulta/pessoa-consulta.page').then((m) => m.PessoaConsultaPage),
        // Cadastro/edição são rotas filhas em vez de irmãs: assim a consulta
        // (busca, página, itens) fica montada por trás do popup — só o
        // router-outlet filho troca. Rota irmã destruiria a consulta ao
        // navegar pra /pessoas/:id/editar, perdendo a busca (ver
        // cadastro-dialog-host.base.ts).
        children: [...popupsPessoas, { path: 'emprestimos', children: popupsEmprestimos }]
      },
      {
        path: 'quartos',
        loadComponent: () =>
          import('./features/quartos/consulta/quarto-consulta.page').then((m) => m.QuartoConsultaPage),
        children: [
          {
            path: 'novo',
            loadComponent: () =>
              import('./features/quartos/cadastro/quarto-cadastro-dialog.page').then(
                (m) => m.QuartoCadastroDialogPage
              )
          },
          {
            path: ':id/editar',
            loadComponent: () =>
              import('./features/quartos/cadastro/quarto-cadastro-dialog.page').then(
                (m) => m.QuartoCadastroDialogPage
              )
          }
        ]
      },
      {
        path: 'hospitais',
        loadComponent: () =>
          import('./features/hospitais/consulta/hospital-consulta.page').then((m) => m.HospitalConsultaPage),
        children: [
          {
            path: 'novo',
            loadComponent: () =>
              import('./features/hospitais/cadastro/hospital-cadastro-dialog.page').then(
                (m) => m.HospitalCadastroDialogPage
              )
          },
          {
            path: ':id/editar',
            loadComponent: () =>
              import('./features/hospitais/cadastro/hospital-cadastro-dialog.page').then(
                (m) => m.HospitalCadastroDialogPage
              )
          }
        ]
      },
      {
        path: 'estadias',
        loadComponent: () =>
          import('./features/estadias/consulta/estadia-consulta.page').then((m) => m.EstadiaConsultaPage),
        children: popupsEstadias
      },
      {
        path: 'voluntarios',
        loadComponent: () =>
          import('./features/voluntarios/consulta/voluntario-consulta.page').then((m) => m.VoluntarioConsultaPage),
        children: popupsVoluntarios
      },
      {
        path: 'emprestimos',
        loadComponent: () =>
          import('./features/emprestimos/consulta/emprestimo-consulta.page').then((m) => m.EmprestimoConsultaPage),
        children: popupsEmprestimos
      },
      {
        path: 'materiais',
        loadComponent: () =>
          import('./features/materiais/consulta/material-consulta.page').then((m) => m.MaterialConsultaPage),
        children: popupsMateriais
      },
      {
        path: 'parametros',
        canActivate: [perfilGuard],
        data: { perfis: ['geral'] },
        loadComponent: () => import('./features/parametros/parametros.page').then((m) => m.ParametrosPage)
      },
      {
        path: 'busca',
        loadComponent: () => import('./features/busca/busca.page').then((m) => m.BuscaPage),
        children: popupsDeTodos
      },
      {
        path: 'relatorios',
        loadComponent: () =>
          import('./features/relatorios/relatorios-dashboard.page').then((m) => m.RelatoriosDashboardPage)
      },
      {
        path: 'relatorios/:tipo',
        loadComponent: () =>
          import('./features/relatorios/relatorio-detalhe.page').then((m) => m.RelatorioDetalhePage)
      },
      {
        // Protótipo do fluxo de assinatura por toque — ver contrato-demo.page.ts.
        path: 'contrato-demo',
        loadComponent: () => import('./features/contrato-demo/contrato-demo.page').then((m) => m.ContratoDemoPage)
      },
      {
        path: 'solicitacoes-cadastro',
        loadComponent: () =>
          import('./features/solicitacoes-cadastro/consulta/solicitacao-cadastro-consulta.page').then(
            (m) => m.SolicitacaoCadastroConsultaPage
          )
      }
    ]
  }
];
