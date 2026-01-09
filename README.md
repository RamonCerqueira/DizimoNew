# Pastoral do Dízimo

Sistema web para gestão de dízimos da Igreja Católica Nossa Senhora da Piedade.

## 🎨 Características

- ✅ **Autenticação JWT** - Login seguro com tokens JWT
- ✅ **Painel do Dizimista** - Visualizar parcelas mensais e status de pagamento
- ✅ **Painel Administrativo** - Gerenciar parcelas e confirmar pagamentos
- ✅ **Reset de Senha (Dizimista)** - Confirma dados e envia link temporário
- ✅ **Gestão de Usuários (Admin)** - Edição, exclusão e troca de senha
- ✅ **Mensagens e Avisos** - Composição, envio programado e histórico
- ✅ **Geração Automática de Parcelas** - Parcelas criadas automaticamente no cadastro
- ✅ **QR Code PIX** - Código PIX para facilitar pagamentos
- ✅ **Design Responsivo** - Funciona em desktop, tablet e mobile
- ✅ **Cores Oficiais** - Azul (#003d7a) e Amarelo (#ffc600) da Igreja

## 🚀 Tecnologias

- **Frontend**: Next.js 14, React 18, TypeScript, Tailwind CSS 4
- **Backend**: Next.js API Routes, Node.js
- **Banco de Dados**: PostgreSQL com Prisma ORM
- **Autenticação**: JWT (JSON Web Tokens)
- **Criptografia**: bcryptjs

## 📋 Pré-requisitos

- Node.js 18+
- npm ou yarn
- PostgreSQL instalado e rodando

## 🌍 Multi-tenancy e Organizações

O sistema suporta múltiplas igrejas/organizações. O email do usuário define sua organização (ex: `usuario@dizimopnspm.com` pertence à `pnspm`).

### Configuração de Organização
Para criar a organização inicial e associar os usuários existentes:

```bash
npx prisma db seed
```

## ☁️ Deploy (Vercel + Supabase)

### 1. Banco de Dados (Supabase)
1. Crie um projeto no [Supabase](https://supabase.com).
2. Vá em **Project Settings > Database** e copie a "Connection String" (Nodejs).
3. Atualize o `DATABASE_URL` no seu `.env` (Use a porta 6543 para Transaction Mode ou 5432 para Session Mode).
4. Aplique as migrações:
   ```bash
   npx prisma migrate deploy
   ```

### 2. Vercel
1. Instale a Vercel CLI ou conecte seu repositório GitHub à Vercel.
2. Nas configurações do projeto na Vercel, adicione as variáveis de ambiente:
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `NEXT_PUBLIC_APP_URL`
3. O comando de build padrão (`next build`) já executará `prisma generate` (configurado no `postinstall`).

## 🔧 Instalação

### 1. Clonar o repositório

```bash
git clone <seu-repositorio>
cd pastoral-dizimo
```

### 2. Instalar dependências

```bash
npm install
```

### 3. Configurar variáveis de ambiente

Crie um arquivo `.env.local` na raiz do projeto:

```env
# Banco de Dados PostgreSQL
DATABASE_URL="postgresql://usuario:senha@localhost:5432/pastoral_dizimo"

# JWT Secret (gere uma chave segura)
JWT_SECRET="sua_chave_secreta_super_segura_aqui_2024"

# Aplicação
NEXT_PUBLIC_APP_NAME="Pastoral do Dízimo"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Email (opcional em dev; obrigatório em produção se usar reset por email)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_SECURE="false"
SMTP_USER="seu_email"
SMTP_PASSWORD="sua_senha_ou_app_password"
SMTP_FROM="noreply@pastoral-dizimo.com"
```

### 4. Criar banco de dados

```bash
createdb pastoral_dizimo
```

### 5. Executar migrations

```bash
npm run prisma:migrate
```

### 6. Adicionar QR Code PIX

Coloque a imagem do seu QR Code PIX em `public/qr.png`

## 🏃 Executar o projeto

### Desenvolvimento

```bash
npm run dev
```

Acesse http://localhost:3000

### Build para produção

```bash
npm run build
npm start
```

## 📁 Estrutura do Projeto

```
src/
├── app/
│   ├── api/                    # Rotas de API
│   │   ├── auth/              # Autenticação (login, registro)
│   │   │   └── password-reset/ # Reset de senha (request/confirm)
│   │   ├── parcels/           # Parcelas do usuário
│   │   └── admin/             # Rotas administrativas
│   ├── dizimista/             # Painel do dizimista
│   │   └── avisos/            # Avisos e notificações
│   ├── admin/                 # Painel administrativo
│   ├── register/              # Página de registro
│   ├── reset/                 # Página de reset de senha
│   ├── layout.tsx             # Layout raiz
│   ├── page.tsx               # Página de login
│   └── globals.css            # Estilos globais
├── lib/
│   ├── auth.ts                # Funções de autenticação
│   └── parcels.ts             # Funções de parcelas
└── components/                # Componentes reutilizáveis

prisma/
├── schema.prisma              # Schema do banco de dados
└── migrations/                # Migrations do banco

public/
└── qr.png                     # QR Code PIX
```

## 👤 Usuários Padrão

Após executar as migrations, você pode criar usuários através da página de registro.

### Criar Admin (via SQL)

```sql
-- Conectar ao banco e executar:
UPDATE "User" SET role = 'admin' WHERE email = 'seu@email.com';
```

## 🔐 Segurança

- Senhas são criptografadas com bcryptjs
- Tokens JWT expiram em 7 dias
- Proteção CORS e validação de entrada
- Variáveis sensíveis em `.env.local`
- Token de reset de senha é temporário e armazenado apenas como hash
- Auditoria administrativa registra ações sem armazenar senha em claro

## 📊 Funcionalidades

### Painel do Dizimista

- Visualizar todas as parcelas
- Ver status de pagamento (pendente/pago)
- Acessar QR Code PIX para pagamento
- Estatísticas de parcelas abertas e pagas
- Receber avisos/notificações no menu "Avisos"
- Solicitar redefinição de senha em `/reset`

### Painel Administrativo

- Listar todas as parcelas de todos os usuários
- Filtrar por status (pendente/pago)
- Confirmar pagamentos
- Ver informações do dizimista (nome, email, telefone)
- Estatísticas gerais
- Gerenciar usuários: criar, editar, trocar senha e excluir
- Criar mensagens e programar envios, com histórico e contagem de avisos

## 👮 Permissões (hierárquico)

- `user`: dizimista
- `conference`: acesso limitado ao painel administrativo (sem gestão de usuários)
- `admin`: acesso completo (usuários, mensagens, confirmações, auditoria)

## 🔁 Reset de senha (fluxo do usuário)

1. Acesse `/reset` e confirme: email, nome completo e telefone cadastrado
2. Se os dados baterem, o sistema envia um link temporário por email (expira em 30 min)
3. No link, defina uma nova senha (mín. 8 caracteres)

## 📨 Mensagens e avisos (fluxo do admin)

- Crie mensagens no painel Admin (aba "Mensagens")
- Selecione audiência: todos os dizimistas, por perfil ou IDs específicos
- Defina envio imediato ou agendamento
- Para efetivar envios agendados, use o botão "Despachar envios" (ou chame a rota via job externo)

## 🛠️ Desenvolvimento

### Gerar cliente Prisma

```bash
npm run prisma:generate
```

### Abrir Prisma Studio

```bash
npm run prisma:studio
```

### Executar testes

```bash
npm test
```

## 📝 Notas Importantes

- O valor das parcelas é armazenado em centavos no banco de dados
- As parcelas são geradas automaticamente no cadastro (do mês atual até dezembro)
- Em janeiro, novas parcelas são geradas para usuários ativos
- O QR Code PIX deve ser uma imagem PNG em `public/qr.png`

## 🚀 Deploy

### Vercel

1. Faça push para GitHub
2. Conecte o repositório no Vercel
3. Configure as variáveis de ambiente
4. Deploy automático

### Outras plataformas

Veja a documentação do Next.js para deploy em outras plataformas.

## 📞 Suporte

Para dúvidas ou problemas, entre em contato com a equipe de desenvolvimento.

## 📄 Licença

Este projeto é propriedade da Igreja Católica Nossa Senhora da Piedade.

---

**Desenvolvido com ❤️ para a Igreja Católica Nossa Senhora da Piedade**
