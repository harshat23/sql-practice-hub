# SQL Practice Hub

A free website for learning SQL. It has 30 lessons, 100 practice questions, 30 challenges, 100 interview questions, a quiz with 62 questions, a playground and a progress page. SQL runs inside the visitor's browser, so there is no server, no database and no monthly cost.

## 1. Open the website on your computer

**Quick way:** unzip the folder and double-click `index.html`. Everything works, including the SQL editor.

**With a local web server** (this is closer to the real website). Docker Desktop must be open. Open PowerShell in the `sql-practice-hub` folder and run:

```
docker run --rm -p 8080:80 -v "${PWD}:/usr/share/nginx/html:ro" nginx:alpine
```

Then open <http://localhost:8080>. You should see the homepage. Press Ctrl+C to stop it.

## 2. Fill in your settings

Open `site.config.json` in Notepad:

| Setting | What to write |
|---|---|
| `siteUrl` | The address of your website, for example `https://your-name.github.io/sql-practice-hub/` |
| `contactEmail` | The email address for visitors. It will be public, so use a separate one. |
| `adsenseClient` | Leave it empty until AdSense approves the site |
| `adSlots` | Leave them empty until AdSense approves the site |
| `lastUpdated` | The date shown on the legal pages |

Then build the pages again. With Docker:

```
docker run --rm -v "${PWD}:/app" -w /app node:22-alpine node tools/build.js
```

If Node.js 18 or newer is installed, `node tools/build.js` is enough. You should see `Built 174 pages`.

**Do this before you publish.** Without `siteUrl`, the sitemap has a dummy address. Without `contactEmail`, the contact page shows `[contact email]`.

## 3. Publish on GitHub Pages

1. Sign in at <https://github.com> and create a new repository called `sql-practice-hub`. On the free plan, GitHub Pages needs a **public** repository, so everyone can see the files.
2. Choose **uploading an existing file**. Drag everything **inside** the `sql-practice-hub` folder into the page. `index.html` must be at the top level. If GitHub says that there are more than 100 files, upload the folders in smaller groups, or use Git:

   ```
   git init -b main
   git add .
   git commit -m "Add SQL Practice Hub"
   git remote add origin https://github.com/YOUR-NAME/sql-practice-hub.git
   git push -u origin main
   ```

3. Open **Settings**, then **Pages**. Under **Source**, choose **Deploy from a branch**. Choose `main` and `/ (root)`, then **Save**.
4. Wait a few minutes. The address appears at the top of the same page.
5. Open the address and run the checklist in section 5.
6. Add the site to [Google Search Console](https://search.google.com/search-console) and submit `sitemap.xml`, so that Google can find the pages.

GitHub can change its menus. If a name is different, look for the closest one.

## 4. Add Google AdSense

Approval and income are never certain. Income depends on how many real people visit. The AdSense rules below were written from general knowledge and not checked online: **[to confirm]** in the AdSense help pages before you apply.

**Before you apply**

- Use your own domain, such as `example.com`. A free `github.io` address may not be accepted, because AdSense wants a site that you own, and its `ads.txt` file must be at the top of the domain. [to confirm]
- Fill in the contact email. Read the privacy policy, terms and disclaimer, and change what does not fit. They are drafts, not legal advice.
- Publish the site and let some real visitors come first.

**When AdSense gives you a code**

1. Find your publisher ID in the AdSense account. It looks like `ca-pub-` followed by 16 digits.
2. Write it in `adsenseClient` in `site.config.json`.
3. Build again and upload the changed files. The build adds the AdSense script to every page, creates `ads.txt`, and changes the text about ads in the privacy policy and the disclaimer.

**After approval**

1. In AdSense, create three responsive display ad units: homepage, lesson and practice.
2. Write their slot numbers in `adSlots`.
3. Build again and upload.

The three places are marked in the HTML with the comment `AD SPACE`. They are on the homepage, in every lesson between the sample data and the examples, and on the practice page after the beginner questions. Until you add a slot number they are invisible.

**Never click your own ads** and never ask others to click. Google can close the account. For visitors in Europe and the UK, Google asks for a consent message. AdSense has a tool for it. [to confirm]

## 5. Test checklist

- [ ] The homepage opens, and **Run** in its editor shows a table
- [ ] Every link in the menu and the footer works
- [ ] The theme button changes the colours, and the choice stays after a reload
- [ ] Lesson 1: **Try it below** works, both exercises can be checked, and **Mark lesson as complete** works
- [ ] Practice: the filters work, and a solved question shows **Done** in the list
- [ ] A wrong answer shows a helpful message
- [ ] A challenge adds points on the Challenges page
- [ ] Interview: the search and **Show all answers** work
- [ ] Quiz: finish a test, read the explanations and restart
- [ ] Playground: run a `DELETE`, then use **Restore sample data**
- [ ] Playground: an empty query and a spelling mistake both show a clear message
- [ ] My progress shows the correct numbers
- [ ] The site looks right on your phone
- [ ] The contact page shows your email address

There is also an automatic test of the content, every solution and every link:

```
docker run --rm -v "${PWD}:/app" -w /app node:22-alpine node tools/test.js
```

## 6. Change the content

Do not edit the HTML files, because the build replaces them. Edit these files, then build and test:

| File | Content |
|---|---|
| `data/lessons-beginner.js`, `lessons-intermediate.js`, `lessons-advanced.js` | Lessons |
| `data/questions.js` | Practice questions |
| `data/challenges.js` | Challenges |
| `data/interview.js` | Interview questions |
| `data/mcqs.js` | Quiz |
| `data/examples.js` | Playground examples |
| `js/sample-db.js` | The five sample tables |
| `tools/static-pages.js` | Homepage and legal pages |
| `css/style.css`, `css/responsive.css` | Design |

All output tables are made by running the real query during the build. A question with a broken solution stops the build.

## 7. Known limits

- Progress is saved in one browser. It does not follow the visitor to another device.
- Solutions are inside the page, so a visitor can always look them up. This is a practice site, not an exam system.
- The playground uses SQLite. Some commands of other databases do not exist there, such as `CREATE DATABASE` and `TRUNCATE`. The lessons explain the differences.
- When you open the site by double-clicking, a very heavy query can freeze the tab. On a web server it is stopped after 8 seconds.

## 8. Licenses

- [sql.js](https://github.com/sql-js/sql.js) 1.17.0, MIT license, in `assets/vendor/`
- IBM Plex fonts, SIL Open Font License, in `assets/fonts/`
