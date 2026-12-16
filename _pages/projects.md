---
layout: page
title: research
seo_title: Research
seo_description: Teng Liu studies climate tipping points, complex systems and critical phenomena, and applies machine learning to physics and Earth system science.
schema_type: CollectionPage
permalink: /projects/
nav: true
nav_order: 3
dropdown: true
children:
  - title: Tipping Points
    permalink: /projects/tipping-points/
  - title: Complex Systems
    permalink: /projects/complex-systems/
  - title: Critical Phenomena
    permalink: /projects/critical-phenomena/
  # - title: divider
  - title: Artificial Intelligence
    permalink: /projects/artificial-intelligence/
---

<ul>
  {% for topic in page.children %}
    <li><a href="{{ topic.permalink | relative_url }}">{{ topic.title }}</a></li>
  {% endfor %}
</ul>
