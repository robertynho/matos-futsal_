# Matos Futsal — Aplicativo PWA & Nuvem (Firebase Hosting)

Aplicativo oficial de gestão esportiva para a escolinha **Matos Futsal** (Categorias **B: 11 a 14 anos** e **A: 15 a 17 anos**).

## Como publicar na sua conta Google Firebase (Passo a Passo)

1. **Instale o Node.js** no computador (https://nodejs.org — versão LTS).
2. **Crie o projeto no Firebase Console** (https://console.firebase.google.com):
   - Crie o projeto (ex: `matos-futsal`).
   - Ative o **Firestore Database** em modo de teste na região `southamerica-east1 (São Paulo)`.
   - Em **Configurações do Projeto > Seus Aplicativos > Web (`</>`)**, copie as chaves do `firebaseConfig`.
3. **Cole suas chaves no projeto**:
   - Abra o arquivo `src/firebaseConfig.js` e substitua os campos de `firebaseConfig` pelas chaves copiadas.
   - Abra o arquivo `.firebaserc` e substitua `SEU-ID-DO-PROJETO-FIREBASE` pelo ID do seu projeto.
4. **Suba para a nuvem do Google**:
   Abra o terminal dentro desta pasta e execute:
   ```bash
   npm install
   npm install -g firebase-tools
   firebase login
   npm run deploy
   ```
5. **Pronto!** O terminal exibirá o link oficial (`https://seu-projeto.web.app`) pronto para abrir no celular e clicar em **Instalar App**.
