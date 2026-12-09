# NextCut — Refinamento Visual, Novo Logo e Arquitetura Frontend Limpa

Plano de arquitetura e design para aplicar a nova identidade visual do NextCut (logo transparente sem fundo, tela de login cinematográfica ocupando 50% da tela, introdução com as 3 novas artes de barbearia integradas em fundo escuro sem moldura cinza) e consolidar uma arquitetura 100% frontend local limpa, eliminando rotas REST de teste para que você conecte sua API do zero sem conflitos ou erros.

---

## Decisões Confirmadas com o Usuário

> [!IMPORTANT]
> - **Escopo de API**: Remoção das rotas `/api/v1` de dados/REST, mantendo o frontend operando de forma 100% autônoma, rápida e local via repositório TypeScript (`lib/nextcut-repository.ts` / `lib/saas.ts`) sem requisições de rede falhas, pronto para plugar sua nova API personalizada.
> - **Tela de Login (`AuthView.tsx`)**: A metade esquerda (50% no desktop) será preenchida em tela cheia com a foto cinematográfica do cliente na cadeira da barbearia (`/assets/aistudio/iniciologin_6a8d4a97.jpg`), com degradê escuro elegante, texto refinado e o novo logo.
> - **Apresentação / Introdução (`OnboardingFlow.tsx`)**: Substituição das imagens antigas pelas 3 novas artes temáticas (`imagem1introdu__o_563e6409.png`, `imagem2introducao_8929af2c.png`, `imagem3introducao_a64effdf.png`), integradas com fundo escuro contínuo sem a caixa/moldura cinza anterior.
> - **Marca da Navbar**: Aplicação do novo logo transparente (`/assets/aistudio/logonextcut_3d470926.png`) em toda a barra de navegação desktop e mobile, removendo o quadrado azul com cantos arredondados para um visual limpo e profissional.

---

## 1. Visão Geral e Conceito do Produto

O NextCut ganha uma presença visual premium de alta barbearia moderna com estética visual marcante e arquitetura frontend enxuta:
- **Público-alvo**: Barbearias modernas, profissionais e clientes que exigem agendamento rápido e confiável na web e no celular.
- **Valor Principal**: Frontend fluido, sem dependências de servidores intermediários, com estética de estúdio profissional, contratos de dados tipados e código limpo para conexão direta com o futuro backend do usuário.

---

## 2. Experiência do Usuário e Design Visual

### A. Barra de Navegação & Identidade (Desktop & Mobile)
- **Novo Logo Transparente**: Uso direto de `/assets/aistudio/logonextcut_3d470926.png` sem moldura ou caixa de fundo em:
  - Sidebar lateral expansível no desktop (`NextCutApp.tsx`).
  - Barra superior compacta mobile (`NextCutApp.tsx`).
  - Cabeçalho das telas de autenticação (`AuthView.tsx`).
  - Telas da introdução (`OnboardingFlow.tsx`).
- **Comportamento da Sidebar**: Ícones refinados no estado recolhido (76px) e abertura suave para a direita (268px) ao passar o mouse ou fixar no botão de pin.

### B. Tela de Entrada / Login (`AuthView.tsx`)
- **Divisão 50% / 50% em Desktop**:
  - **Lado Esquerdo (50%)**: Foto cinematográfica em tela cheia (`iniciologin_6a8d4a97.jpg`) com degradê overlay suave (`rgba(10, 15, 30, 0.75)` para `rgba(10, 15, 30, 0.45)`), novo logo em destaque, tipografia refinada e kpis contextuais discretos.
  - **Lado Direito (50%)**: Painel de login/registro limpo com campos com ícones, validações em tempo real e alternância fluida entre Login e Cadastro.
- **Mobile**: Banner superior fotográfico imersivo com o novo logo e formulário ergonômico.

### C. Fluxo de Introdução (`OnboardingFlow.tsx`)
- **Arte 1**: `/assets/aistudio/imagem1introdu__o_563e6409.png` (Barbeiro com tesoura no cenário temático de barbearia).
- **Arte 2**: `/assets/aistudio/imagem2introducao_8929af2c.png` (Barbeiro com máquina e cartão na barbearia).
- **Arte 3**: `/assets/aistudio/imagem3introducao_a64effdf.png` (Barbeiro apontando para o smartphone com checklist de cortes).
- **Tratamento Visual**: Remoção do contêiner cinza (`#DFE4EC` / `#E6EAF0`); as artes integram-se organicamente a um fundo escuro estúdio com gradientes radiais profundos e transições suaves entre as etapas.

---

## 3. Arquitetura Frontend e Limpeza de APIs

```
┌────────────────────────────────────────────────────────┐
│                       NextCut UI                       │
│  (NextCutApp · AuthView · Onboarding · SaasConsole)   │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│               NextCut Repository Layer                 │
│               (lib/nextcut-repository.ts)              │
│       • LocalStorage v2 State Engine (100% Front)      │
│       • Typed CRUD: Barbers, Services, Appointments    │
│       • Single Source of Truth: lib/saas.ts            │
└───────────────────────────┬────────────────────────────┘
                            │
              ┌─────────────┴─────────────┐
              ▼                           ▼
┌───────────────────────────┐   ┌───────────────────────────┐
│     Client Local State    │   │ Future Custom API Ready   │
│   (Indexed/LocalStorage)  │   │  (Ready for your Backend) │
└───────────────────────────┘   └───────────────────────────┘
```

### Limpeza e Refinamento de Código:
1. **Remoção de Rotas REST de Dados**: Remover o diretório `/app/api/v1` e quaisquer chamadas HTTP desnecessárias para endpoints de mock, mantendo a camada de repositório limpa e operando localmente no navegador.
2. **Eliminação de Código Morto**: Limpar rotas de autenticação mock de backend mantendo a adaptação de autenticação do cliente (`PreviewAuthAdapter.tsx` e `ClerkAuthAdapter.tsx`) estáveis e reativas.
3. **Resolução de Erros e Validações**:
   - Manter 100% de cobertura nos testes unitários em `lib/*.test.ts` (39/39 passando).
   - Garantir compilação TypeScript limpa (`next build` / `compile_applet`) e conformidade no linter (`lint_applet`).

---

## 4. Plano de Execução em Etapas

1. **Atualizar Identidade de Marca e Logotipos**:
   - Substituir o ícone da navbar e das telas principais por `/assets/aistudio/logonextcut_3d470926.png`, removendo containers e caixas de fundo desnecessárias.
2. **Construir a Nova Tela de Login (50% Fotográfica)**:
   - Reformular o layout desktop de `AuthView.tsx` com `iniciologin_6a8d4a97.jpg` cobrindo a metade esquerda inteira com overlay escuro refinado e texto elegante.
3. **Atualizar a Apresentação / Onboarding**:
   - Atualizar `lib/onboarding.ts` e `OnboardingFlow.tsx` para as 3 novas artes, removendo as caixas cinzas e integrando em fundo escuro contínuo.
4. **Limpeza Arquitetural da Camada de API**:
   - Remover `/app/api/v1`, simplificar `lib/nextcut-repository.ts` para modo local puro sem chamadas remotas instáveis, e documentar o modelo para a sua nova API.
5. **Verificação Completa de Compilação e Visual**:
   - Executar testes unitários, `compile_applet`, `lint_applet` e validação visual no browser (desktop e mobile).
