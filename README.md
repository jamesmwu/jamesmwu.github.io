# James's Website

Hello! Welcome to the README of my website. I had a lot of fun building this! If
you have any suggestions or notice any issues, feel free to reach out to me at
jamesw0462@gmail.com.

## Available Scripts

### `npm run dev`

Runs the app in the development mode.\
Open [http://localhost:5173](http://localhost:5173) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

Local world preview (starts empty, changes last until reload):

```
npm run dev
```

Then open [http://localhost:5173/?demo=1](http://localhost:5173/?demo=1).

Firebase client config lives in `src/constants/firebaseConfig.ts`. Personal world
data belongs in Cloud Firestore, never in this repository.

### `npm run deploy`

Publishes the app to GitHub Pages. First run `npm run build` to create the
production build, then run `npm run deploy` to publish it.

You can also use `npm run deploy -- -m "Deploy React app to GitHub Pages"` to
specify a commit message.
