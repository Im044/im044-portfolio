# Im044 Interactive Portfolio & Forkable Resume Template

A modern, dark-cyber **Interactive Portfolio Website** built from **Muhammed Muffasil's** (`@Im044`) resume and live GitHub repositories — designed so **anyone can fork this repo and launch their own interactive portfolio in 2 minutes**.

---

## Features
- **Interactive Terminal (`Ctrl+K`)**: Run commands (`help`, `whoami`, `skills`, `soc`, `experience`, `projects`, `certs`, `contact`, `sync`) directly on the page.
- **Live GitHub Repo Sync**: Fetches live repositories from the GitHub REST API (`https://api.github.com/users/<handle>/repos`) with instant search and category filters (`SOC`, `AI`, `IT/Cloud`).
- **Role-Filterable Skills & Experience Timeline**: Filterable technical stack, enterprise experience timeline, education, and certifications.
- **Zero Build Step**: Pure HTML, CSS, JavaScript, and `data/profile.json` — deploys instantly on **GitHub Pages** or **Docker**.

---

## Create Your Own Portfolio (For Anyone Forking This Repo)

1. **Fork or Use This Repository**: Click **Fork** (or **Use this template**) on GitHub.
2. **Edit `data/profile.json`**: Replace `name`, `handle` (your GitHub username), `headline`, `summary`, `skillCategories`, `experience`, `featuredRepos`, `education`, and `certifications` with your own details.
3. **Enable GitHub Pages**:
   - Go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
   - Push to `main` — `.github/workflows/deploy.yml` automatically deploys your live site to `https://<your-username>.github.io/<repo-name>/`.

---

## Run Locally or via Docker

### Local Preview
```bash
python -m http.server 8080
```
Open `http://localhost:8080`.

### Docker
```bash
docker build -t im044-portfolio .
docker run --rm -p 8080:80 im044-portfolio
```

---

## License

MIT — see [LICENSE](./LICENSE).
