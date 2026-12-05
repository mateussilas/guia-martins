# Guia Martins: como colocar o site no ar (grátis)

O site fica guardado no **GitHub**, é publicado pelo **Cloudflare Pages** e você edita tudo pelo **Pages CMS**, com formulários e envio de fotos. As três contas são gratuitas.

O endereço gratuito vai ser algo como `guia-martins.pages.dev`. Mais tarde, se quiser um endereço próprio (`.com.br`), é só registrar o nome e ligar ao mesmo site.

## 1. GitHub (onde o site fica guardado)

1. Crie uma conta em https://github.com
2. Clique em **New repository**, dê o nome `guia-martins` e clique em **Create repository**.
3. Envie os arquivos desta pasta para ele. O jeito mais fácil: me diga o nome do repositório que eu envio tudo por você. Se preferir fazer sozinho, use **Add file > Upload files** e arraste o conteúdo da pasta. Arquivos que começam com ponto (como `.pages.yml`) ficam ocultos no Mac e no Windows; nesse caso, crie-os com **Add file > Create new file** e cole o conteúdo.

## 2. Cloudflare Pages (onde o site fica no ar)

1. Crie uma conta em https://dash.cloudflare.com
2. Vá em **Workers & Pages > Create > Pages > Connect to Git** e escolha o repositório `guia-martins`.
3. Preencha:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Clique em **Save and Deploy**. Em um ou dois minutos o site está no ar no endereço `nome-do-projeto.pages.dev`.
5. Abra `content/config/site.json` (ou **Configurações do site** no painel) e coloque esse endereço no campo **Endereço do site**.

## 3. Pages CMS (o seu painel para editar)

1. Entre em https://app.pagescms.org com a sua conta do GitHub.
2. Autorize o acesso ao repositório `guia-martins` e abra o projeto.
3. No menu da esquerda aparecem:
   - **Lugares:** adicionar, editar ou esconder estabelecimentos.
   - **Configurações do site:** nome, frase, WhatsApp de cadastro.
   - **Fotos das categorias:** as fotos dos pratos que giram na página inicial.
4. Cada vez que você clica em **Save**, o site se atualiza sozinho em cerca de 1 a 2 minutos.

## Como cadastrar um lugar

- **Fotos:** coloque quantas quiser. A primeira vira a capa. Prefira fotos deitadas, claras, de até 3 MB. O site reduz e otimiza tudo sozinho.
- **Cardápio:** cada seção (Pratos, Bebidas, Pizzas…) vira uma página do cardápio-livro. Marque um item como **Prato da casa** para ele aparecer em destaque.
- **Localização:** no Google Maps, segure o dedo em cima do lugar. Aparecem dois números, como `-6.0857, -37.9108`. O primeiro é a latitude, o segundo é a longitude.
- **WhatsApp:** só números, com 55 e DDD. Ex.: `5584999998888`.
- **Horários:** uma linha para cada horário. Um restaurante que abre no almoço e no jantar tem duas linhas. Se fecha depois da meia-noite, escreva `00:30` e o site entende.
- **Dados de exemplo:** os 8 lugares que vêm no site são de exemplo. Apague-os (ou desmarque **Mostrar no site**) quando colocar os lugares reais.

## Instalar como aplicativo

Abra o site no celular. No Android (Chrome), toque em **Instalar app** ou **Adicionar à tela inicial**. No iPhone (Safari), toque em **Compartilhar > Adicionar à Tela de Início**. Ele abre em tela cheia, como um aplicativo, e as páginas já visitadas abrem mesmo sem sinal.

## Endereço próprio (quando quiser)

Um `.com.br` custa R$ 40 por ano no https://registro.br. Depois de registrar, no Cloudflare abra o projeto, vá em **Custom domains** e siga os passos.

## Para quem for mexer no código

- `npm install` e depois `npm run build` geram o site em `dist/`.
- `content/lugares/*.json`: um arquivo por lugar. `content/config/`: configurações.
- `src/`: estilos e scripts. `scripts/build.mjs`: gera as páginas e otimiza as fotos.
- Mapas: OpenStreetMap, pelo Leaflet.
