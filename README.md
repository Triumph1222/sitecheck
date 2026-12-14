# SiteCheck

Check a static website folder for broken links and common mistakes before you
publish it. Nothing to install, and your files are not uploaded.

## Use

1. Download this repository.
2. Open `index.html` in your browser.
3. Choose your website folder.

## What it finds

- Links, images, scripts and stylesheets that point at missing files
- File names with the wrong capital letters, which work on Windows but break on
  GitHub Pages and most web servers
- Links to page sections that do not exist
- Empty links and incomplete phone links
- Missing title, meta description, viewport tag or page language
- Images without alt text
- Leftover "lorem ipsum" text

## What it does not check

- Links to other websites
- Files referenced only from CSS, `srcset` or JavaScript

Choose the folder that is the root of your site, so links that start with `/`
resolve correctly.

## Tests

Open `tests.html` in a browser.

## License

[MIT](LICENSE)
