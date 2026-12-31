# Contributing to Keygrove

Thanks for wanting to help! First pull requests are welcome here, including your first one ever.

## Good places to start

- **Add practice lines** in `tools/make_code_lines.py`. No setup beyond Python.
- **Write an Arduino lesson** with a task, tests and a solution.
- **Try it on macOS or Linux** and report what works and what doesn't.
- **Fix a typo** or explain something better.

[Adding lessons](docs/adding-lessons.md) covers the first two. Issues labelled `good first issue` are small and don't need you to know the whole project.

## Making a change

1. Fork the repo and make a branch.
2. Run it with `npm install`, then `npm start`.
3. Make one change per pull request. Small ones get reviewed faster.
4. Run the tests: `npm test`, and `npm run test:bridge` if you touched the Fusion add-in.
5. Open the pull request and say what changed and why. For anything you can see, add a screenshot.

For something big, like a new course or a change to the layout, please open an issue first so you don't spend a weekend on something that won't fit.

## Style

- There's no build step or framework, so please don't add one.
- Match the code around you. Explain *why* in comments, not *what*.
- Write lessons in plain words. When someone gets it wrong, tell them what to look at.

## AI tools

Using them is fine; Keygrove was built with their help. Read, test and understand what you submit, and mention it in the pull request.

## Being decent

Be kind and patient. People learning are the whole point of this project.

By contributing, you agree that your work is released under the [MIT licence](LICENSE).
