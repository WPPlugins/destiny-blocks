=== Destiny Blocks ===
Contributors: aburkalo
Tags: gutenberg, ajax search, image hotspots, filterable list, responsive table
Requires at least: 6.6
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.0.1
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Destiny Blocks for Gutenberg adds Ajax Search, Image Reveal List, Image Hotspots, Filterable List and Responsive Table to WordPress for free.

== Description ==

**Destiny Blocks for Gutenberg** gives visitors a way to search your site, explore your work and compare options. All five blocks are free. No account or licence key is required.

The blocks inherit colours and typography from your theme. Use the editor to adjust individual blocks and preview your changes.

= Ajax Search =

After more than three years in Destiny Elements, Ajax Search is now a Gutenberg block.

Show matching posts, pages or products as visitors type. Add search to a page, template part or navigation menu. Choose filters, suggestions, thumbnails and excerpts. With WooCommerce, you can also search by SKU and show prices.

= Image Reveal List =

Build a portfolio, team directory or artist lineup. Add a name and a photo to each row. The photo appears when someone hovers over the name or focuses it with the keyboard. On touchscreens and in narrow columns, photos stay visible.

Add a description to make a row expandable, link the name to a page or add a separate button. You can adjust the image size, rotation, transition and row dividers.

= Image Hotspots =

Turn a map, floor plan or product photo into an interactive guide. Place a marker on the image, add a label and describe what visitors will find there. Fine-tune the position with the arrow keys or enter percentages.

Choose **tooltips**, a **numbered accordion** or **both**. Visitors can explore the points with a mouse, keyboard or touchscreen.

= Filterable List =

Let visitors browse projects by discipline, workshops by day or resources by topic. Enter each item, give it a group name and add up to two details and an optional link.

To display filter buttons, turn on **Show filters** and add named items to at least two groups.

= Responsive Table =

Compare plans, prices or features. Add a caption, column headings, optional row headings and links in individual cells.

Choose how the table adapts when space is limited. Visitors can expand rows, expand columns or scroll horizontally. The layout responds to the width of the block, so it also works in a narrow column on a desktop.

= Accessibility =

We follow [WCAG 2.2](https://www.w3.org/TR/WCAG22/) guidance when designing the blocks. Features include keyboard navigation, visible focus indicators and support for reduced motion.

Your theme’s colours, the contrast between text and backgrounds, your content and custom styles can affect accessibility. We can’t guarantee WCAG 2.2 conformance for every site. Check contrast and keyboard navigation on your published pages, and add meaningful alternative text to informative images.

= Privacy =

Ajax Search sends queries to your own site through the WordPress REST API. Search terms may appear in browser history and server logs. If you set a custom results URL, that destination receives the query and any selected filter when someone submits the form or selects **View all**.

**Popular searches** is off by default. When enabled, it counts searches that match complete words at the start of public titles. The report stores aggregate counts, references to content and the time of the last match. It does not store raw queries or visitor identifiers.

Up to five terms appear after three qualifying searches each. The report keeps up to 100 entries and removes entries after 90 days of inactivity. Administrators can export or clear the report under **Tools > Ajax Search Log**.

== Installation ==

1. In your WordPress dashboard, open **Plugins > Add Plugin** and search for **Destiny Blocks**.
2. Select **Install Now**, then **Activate**.
3. Edit a post or page. Open the block inserter and search for **Destiny Blocks** or a block name.
4. Insert a block, add your content and preview the page on desktop and mobile.

== Frequently Asked Questions ==

= Do I need the Gutenberg plugin or a particular theme? =

No. Use the block editor included in WordPress 6.6 or later. The colour, typography and spacing controls available in the editor depend on your theme.

= Can I use Ajax Search without WooCommerce? =

Yes. You can search posts, pages and other public searchable content. WooCommerce is only needed for product features such as SKU searches and prices.

= How do I test live search? =

The editor preview uses sample results. Preview the page on your site and type at least two characters. Use the Up and Down arrow keys to move through matches, Enter to open a result and Escape to close the results.

= Does an image reveal need a description or a link? =

No. A name and photo are enough. Press Escape to dismiss a floating image.

= Can I show hotspots without an accordion? =

Yes. Choose tooltips only. Visitors can hover over a marker, focus it with the keyboard or tap it to see the details.

= What happens if JavaScript is unavailable? =

The search form submits normally, the filterable list shows all groups and image hotspots include a numbered key. Expandable descriptions and compact table rows use native HTML controls.

== Screenshots ==

1. Ajax Search suggests “Studio Sundays” and shows matching projects with thumbnails as the visitor types.
2. Image Reveal List previews a photo when a visitor hovers over a project or focuses it with the keyboard.
3. On a phone, Image Reveal List shows thumbnails beside each title and opens more details on tap.
4. Image Hotspots connects a festival map to a numbered accordion. The Boathouse is open.
5. Filterable List groups projects by discipline and aligns years and locations in a narrow column.
6. Responsive Table compares prices, days and nights for three festival passes.
7. On a phone, visitors can expand a pass to see its price and what it includes.

== Changelog ==

= 1.0.1 =
* Filterable List adapts to narrow columns with more compact filters and clearer group headings.
* Image Reveal List keeps names, subtitles and descriptions together on small screens.
* Keyboard focus highlights the label in Image Reveal List and Image Hotspots without covering the row dividers.

= 1.0.0 =
* First public release of Image Reveal List, Image Hotspots, Ajax Search, Filterable List and Responsive Table.
