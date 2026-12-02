SETUP
1. Copy everything in this folder into your site's project root (next to your index.html).
2. In index.html, add this line just before </body>:
     <script src="/t.js" defer></script>
3. Netlify > Site configuration > Environment variables: add ADMIN_PASSWORD = a long password only you know.
4. Deploy with Git (push the repo) or `netlify deploy --prod`. Drag-and-drop deploys do not install the function dependency.
5. Open https://YOUR-SITE.netlify.app/admin/ and sign in.
