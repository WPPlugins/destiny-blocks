=== Destiny Blocks ===
Contributors: aburkalo
Tags: gutenberg, ajax search, image hotspots, filterable list, responsive table
Requires at least: 6.6
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Destiny Blocks for Gutenberg adds five free blocks for live search, image reveals, interactive hotspots, filterable lists and responsive tables.

== Description ==

**Destiny Blocks for Gutenberg** helps visitors explore your work, search your site and compare options on any screen. All five blocks are free and work in the WordPress block editor without a separate account or licence key.

The blocks inherit colours and typography from your theme. Use the editor to adjust individual blocks and preview your changes.

= Image Reveal List =

Build a portfolio, team directory or artist lineup. Add a name and a photo to each row. The photo appears when someone hovers over the name or focuses it with the keyboard. On touchscreens and in narrow columns, photos stay visible.

Add a description to make a row expandable, link the name to a page or add a separate button. You can adjust the image size, rotation, transition and row dividers.

= Image Hotspots =

Turn a map, floor plan or product photo into an interactive guide. Place a marker on the image, add a label and describe what visitors will find there. Fine-tune the position with the arrow keys or enter percentages.

Choose **tooltips**, a **numbered accordion** or **both**. Visitors can explore the points with a mouse, keyboard or touchscreen.

= Ajax Search =

Show matching posts, pages or products as visitors type. Add search to a page, a template part or a Navigation block. Choose what to search, how to order results and how many matches to show.

Add filters, suggestions, thumbnails, excerpts or a link to all results. With WooCommerce, you can also search by SKU and show product prices.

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

1. Image Reveal List shows an artist photo on hover or keyboard focus, with a separate link to the profile.
2. Image Hotspots pairs a festival map with a numbered accordion. The Boathouse is selected.
3. Ajax Search suggests an artist and shows matching pages as the visitor types.
4. Filterable List lets visitors browse the festival programme by day and open individual profiles.
5. Responsive Table compares the price, days and nights included in three festival passes.
6. On a phone, the same table lets visitors expand each pass to see the details.

== Changelog ==

= 1.0.0 =
* First public release of Image Reveal List, Image Hotspots, Ajax Search, Filterable List and Responsive Table.
