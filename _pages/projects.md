---
layout: default
title: Hovik Grigoryan - Portfolio
permalink: /projects/
---

<div class="container gallery-container">
  <div class="project-gallery">
    {% assign sorted_projects = site.projects | sort: "order" %}
    {% for project in sorted_projects %}
      <div class="gallery-item reveal" style="--delay: {{ forloop.index0 | times: 60 }}ms">
        <a href="{{ project.url | relative_url }}" class="card-link">
          <div class="card-media reticle">
            <img src="{{ project.image | relative_url }}" alt="{{ project.title }}" loading="lazy" />
            <span class="r tl"></span><span class="r tr"></span><span class="r bl"></span><span class="r br"></span>
          </div>
          <div class="card-body-x">
            <p>{{ project.title }}</p>
            {% if project.technologies %}
            <ul class="chip-row small">
              {% for t in project.technologies limit: 3 %}<li class="chip">{{ t }}</li>{% endfor %}
            </ul>
            {% endif %}
          </div>
          <span class="card-arrow" aria-hidden="true"><i class="bi bi-arrow-up-right"></i></span>
        </a>
      </div>
    {% endfor %}
  </div>
</div>
