---
title: xv6 Lab Page Table
subtitle: 浅析 xv6 中的页表机制
date: 2026-11-16T15:30:13+08:00
slug: xv6-lab-pagetable
draft: false
description:
keywords:
weight: 0
categories:
  - 学习
collections:
  - xv6
tags:
  - xv6
summary:
featured_image:
featured_image_preview:
password:
message:
repost:
  enable: false
  url:

    # See: https://fixit.lruihao.cn/docs/content-management/front-matter/
---

<div style="max-width: 620px; margin: 56px auto; font-family: 'Noto Serif SC','Songti SC',Georgia,serif; color: light-dark(#2b2b2b, #d1d5db); line-height: 2;">

<p style="font-size: 11px; letter-spacing: .5em; text-transform: uppercase; color: light-dark(#888, #9aa3b2); margin: 0 0 24px;">Preface</p>

<div style="width: 36px; height: 1px; background: light-dark(#111, #e1e6ed); margin-bottom: 34px;"></div>

<p style="font-size: 15px; text-align: justify; text-justify: inter-ideograph; margin: 0 0 18px;">

虚拟地址如何找到物理地址呢？


</p>

<p style="font-size: 13px; color: light-dark(#888, #9aa3b2); letter-spacing: .1em; text-align: right; margin: 40px 0 0;">— 2026/11/16</p>

</div>

## 三级索引机制

xv6 中，64 位虚拟地址只有低 39 位被使用，低 39 位中的前 27 位被拆成 3 个 9 位的索引，也就是三级索引。之所以每级索引占 9 位，是因为这个索引索引的是页表项（PTE），每个 PTE 占 8 个字节，故每页有 512 个 PTE

后 12 位表示页内偏移量，因为一页大小为 4096bytes，故 offset 需要 12 位表示

`satp` 寄存器保存着根页表的**物理地址**

> 在实际使用中，xv6 将虚拟地址限制在 38 位，在 `kernel/riscv.h` 中定义了 `#define MAXVA (1L << (9 + 9 + 9 + 12 - 1))`。在 RISC-V 标准中，第 39 位作为符号位出现，标记位不同的区域，用户地址空间位于正半区，而内核地址空间位于负半区。但 xv6 为了简化设计，弃用了负半区，转而在 `kernel/memlayout.h` 中设定了 `#define KERNBASE 0x80000000L`，高于 `KERNBASE` 的空间就是内核地址空间了

<svg xmlns="http://www.w3.org/2000/svg" style="background: transparent; background-color: transparent; color-scheme: light dark; cursor:pointer;max-width:100%;max-height:578px;" xmlns:xlink="http://www.w3.org/1999/xlink" version="1.1" width="1802px" viewBox="-0.5 -0.5 1802 578" id="ge-svg-SVIfVKwqptDZyk70ip1z" content="&lt;mxfile host=&quot;app.diagrams.net&quot;&gt;&#10;  &lt;diagram name=&quot;第 1 页&quot; id=&quot;sHY3qtBKj73aOUg8780x&quot;&gt;&#10;    &lt;mxGraphModel dx=&quot;2082&quot; dy=&quot;851&quot; grid=&quot;1&quot; gridSize=&quot;10&quot; guides=&quot;1&quot; tooltips=&quot;1&quot; connect=&quot;1&quot; arrows=&quot;1&quot; fold=&quot;1&quot; page=&quot;1&quot; pageScale=&quot;1&quot; pageWidth=&quot;827&quot; pageHeight=&quot;1169&quot; math=&quot;0&quot; shadow=&quot;0&quot;&gt;&#10;      &lt;root&gt;&#10;        &lt;mxCell id=&quot;0&quot; /&gt;&#10;        &lt;mxCell id=&quot;1&quot; parent=&quot;0&quot; /&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-31&quot; edge=&quot;1&quot; parent=&quot;1&quot; source=&quot;4YYd-5ISIH3eC9KDUPZ9-1&quot; style=&quot;edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;defaultLabelBackgroundColor=page;&quot;&gt;&#10;          &lt;mxGeometry relative=&quot;1&quot; as=&quot;geometry&quot;&gt;&#10;            &lt;mxPoint x=&quot;260.00000000000045&quot; y=&quot;370&quot; as=&quot;targetPoint&quot; /&gt;&#10;          &lt;/mxGeometry&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-32&quot; connectable=&quot;0&quot; parent=&quot;4YYd-5ISIH3eC9KDUPZ9-31&quot; style=&quot;edgeLabel;html=1;align=center;verticalAlign=middle;resizable=0;points=[];inheritText=1;defaultLabelBackgroundColor=page;&quot; value=&quot;index&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry relative=&quot;1&quot; x=&quot;0.0769&quot; y=&quot;1&quot; as=&quot;geometry&quot;&gt;&#10;            &lt;mxPoint as=&quot;offset&quot; /&gt;&#10;          &lt;/mxGeometry&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-1&quot; parent=&quot;1&quot; style=&quot;rounded=0;whiteSpace=wrap;html=1;&quot; value=&quot;VPN[2]&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;60&quot; width=&quot;120&quot; x=&quot;200&quot; y=&quot;180&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-2&quot; parent=&quot;1&quot; style=&quot;rounded=0;whiteSpace=wrap;html=1;&quot; value=&quot;VPN[1]&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;60&quot; width=&quot;120&quot; x=&quot;320&quot; y=&quot;180&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-54&quot; edge=&quot;1&quot; parent=&quot;1&quot; source=&quot;4YYd-5ISIH3eC9KDUPZ9-4&quot; style=&quot;edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;defaultLabelBackgroundColor=page;&quot; target=&quot;4YYd-5ISIH3eC9KDUPZ9-43&quot;&gt;&#10;          &lt;mxGeometry relative=&quot;1&quot; as=&quot;geometry&quot;&gt;&#10;            &lt;Array as=&quot;points&quot;&gt;&#10;              &lt;mxPoint x=&quot;500&quot; y=&quot;120&quot; /&gt;&#10;              &lt;mxPoint x=&quot;1000&quot; y=&quot;120&quot; /&gt;&#10;            &lt;/Array&gt;&#10;          &lt;/mxGeometry&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-4&quot; parent=&quot;1&quot; style=&quot;rounded=0;whiteSpace=wrap;html=1;&quot; value=&quot;VPN[0]&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;60&quot; width=&quot;120&quot; x=&quot;440&quot; y=&quot;180&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-55&quot; edge=&quot;1&quot; parent=&quot;1&quot; source=&quot;4YYd-5ISIH3eC9KDUPZ9-5&quot; style=&quot;edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;defaultLabelBackgroundColor=page;&quot; target=&quot;4YYd-5ISIH3eC9KDUPZ9-56&quot;&gt;&#10;          &lt;mxGeometry relative=&quot;1&quot; as=&quot;geometry&quot;&gt;&#10;            &lt;mxPoint x=&quot;1430&quot; y=&quot;280&quot; as=&quot;targetPoint&quot; /&gt;&#10;          &lt;/mxGeometry&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-5&quot; parent=&quot;1&quot; style=&quot;rounded=0;whiteSpace=wrap;html=1;&quot; value=&quot;offset&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;60&quot; width=&quot;140&quot; x=&quot;560&quot; y=&quot;180&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-11&quot; parent=&quot;1&quot; style=&quot;text;html=1;whiteSpace=wrap;strokeColor=none;fillColor=none;align=center;verticalAlign=middle;rounded=0;autosize=1;resizable=0;&quot; value=&quot;9 bits&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;30&quot; width=&quot;50&quot; x=&quot;235&quot; y=&quot;250&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-12&quot; parent=&quot;1&quot; style=&quot;text;html=1;whiteSpace=wrap;strokeColor=none;fillColor=none;align=center;verticalAlign=middle;rounded=0;autosize=1;resizable=0;&quot; value=&quot;9 bits&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;30&quot; width=&quot;50&quot; x=&quot;475&quot; y=&quot;250&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-40&quot; edge=&quot;1&quot; parent=&quot;1&quot; source=&quot;4YYd-5ISIH3eC9KDUPZ9-2&quot; style=&quot;edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;defaultLabelBackgroundColor=page;exitX=0.5;exitY=1;exitDx=0;exitDy=0;&quot; target=&quot;4YYd-5ISIH3eC9KDUPZ9-33&quot;&gt;&#10;          &lt;mxGeometry relative=&quot;1&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-41&quot; connectable=&quot;0&quot; parent=&quot;4YYd-5ISIH3eC9KDUPZ9-40&quot; style=&quot;edgeLabel;html=1;align=center;verticalAlign=middle;resizable=0;points=[];inheritText=1;defaultLabelBackgroundColor=page;&quot; value=&quot;index&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry relative=&quot;1&quot; x=&quot;-0.1295&quot; y=&quot;-1&quot; as=&quot;geometry&quot;&gt;&#10;            &lt;mxPoint as=&quot;offset&quot; /&gt;&#10;          &lt;/mxGeometry&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-13&quot; parent=&quot;1&quot; style=&quot;text;html=1;whiteSpace=wrap;strokeColor=none;fillColor=none;align=center;verticalAlign=middle;rounded=0;autosize=1;resizable=0;&quot; value=&quot;9 bits&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;30&quot; width=&quot;50&quot; x=&quot;355&quot; y=&quot;250&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-16&quot; parent=&quot;1&quot; style=&quot;text;html=1;whiteSpace=wrap;strokeColor=none;fillColor=none;align=center;verticalAlign=middle;rounded=0;autosize=1;resizable=0;&quot; value=&quot;12 bits&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;30&quot; width=&quot;60&quot; x=&quot;600&quot; y=&quot;250&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-17&quot; parent=&quot;1&quot; style=&quot;rounded=0;whiteSpace=wrap;html=1;&quot; value=&quot;&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;60&quot; width=&quot;420&quot; x=&quot;-220&quot; y=&quot;180&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-18&quot; parent=&quot;1&quot; style=&quot;text;strokeColor=none;fillColor=none;html=1;fontSize=22;fontStyle=1;verticalAlign=middle;align=center;autosizeText=1;&quot; value=&quot;Virtual Address&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;50&quot; width=&quot;170&quot; x=&quot;-220&quot; y=&quot;120&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-19&quot; parent=&quot;1&quot; style=&quot;text;html=1;whiteSpace=wrap;strokeColor=none;fillColor=none;align=center;verticalAlign=middle;rounded=0;autosize=1;resizable=0;&quot; value=&quot;25 bits&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;30&quot; width=&quot;60&quot; x=&quot;-55&quot; y=&quot;250&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-47&quot; edge=&quot;1&quot; parent=&quot;1&quot; source=&quot;4YYd-5ISIH3eC9KDUPZ9-21&quot; style=&quot;edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;defaultLabelBackgroundColor=page;&quot; target=&quot;4YYd-5ISIH3eC9KDUPZ9-22&quot; value=&quot;&quot;&gt;&#10;          &lt;mxGeometry relative=&quot;1&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-21&quot; parent=&quot;1&quot; style=&quot;rounded=0;whiteSpace=wrap;html=1;&quot; value=&quot;&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;130&quot; width=&quot;200&quot; x=&quot;-200&quot; y=&quot;490&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-42&quot; edge=&quot;1&quot; parent=&quot;1&quot; source=&quot;4YYd-5ISIH3eC9KDUPZ9-22&quot; style=&quot;edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;defaultLabelBackgroundColor=page;&quot; target=&quot;4YYd-5ISIH3eC9KDUPZ9-33&quot; value=&quot;&quot;&gt;&#10;          &lt;mxGeometry relative=&quot;1&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-22&quot; parent=&quot;1&quot; style=&quot;whiteSpace=wrap;html=1;aspect=fixed;fontFamily=Helvetica;fontSize=12;fontColor=default;fontStyle=0;align=center;verticalAlign=middle;&quot; value=&quot;&amp;lt;font style=&amp;quot;font-size: 25px;&amp;quot;&amp;gt;Page of PTE&amp;lt;/font&amp;gt;&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;300&quot; width=&quot;300&quot; x=&quot;80&quot; y=&quot;370&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-44&quot; edge=&quot;1&quot; parent=&quot;1&quot; source=&quot;4YYd-5ISIH3eC9KDUPZ9-33&quot; style=&quot;edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;defaultLabelBackgroundColor=page;&quot; target=&quot;4YYd-5ISIH3eC9KDUPZ9-43&quot; value=&quot;&quot;&gt;&#10;          &lt;mxGeometry relative=&quot;1&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-33&quot; parent=&quot;1&quot; style=&quot;whiteSpace=wrap;html=1;aspect=fixed;fontFamily=Helvetica;fontSize=12;fontColor=default;fontStyle=0;align=center;verticalAlign=middle;&quot; value=&quot;&amp;lt;font style=&amp;quot;font-size: 25px;&amp;quot;&amp;gt;Page of PTE&amp;lt;/font&amp;gt;&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;300&quot; width=&quot;300&quot; x=&quot;460&quot; y=&quot;370&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-52&quot; edge=&quot;1&quot; parent=&quot;1&quot; source=&quot;4YYd-5ISIH3eC9KDUPZ9-43&quot; style=&quot;edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;defaultLabelBackgroundColor=page;&quot;&gt;&#10;          &lt;mxGeometry relative=&quot;1&quot; as=&quot;geometry&quot;&gt;&#10;            &lt;mxPoint x=&quot;1240&quot; y=&quot;520&quot; as=&quot;targetPoint&quot; /&gt;&#10;          &lt;/mxGeometry&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-43&quot; parent=&quot;1&quot; style=&quot;whiteSpace=wrap;html=1;aspect=fixed;&quot; value=&quot;&amp;lt;font style=&amp;quot;font-size: 25px;&amp;quot;&amp;gt;Page of PTE&amp;lt;/font&amp;gt;&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;300&quot; width=&quot;300&quot; x=&quot;850&quot; y=&quot;370&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-49&quot; parent=&quot;1&quot; style=&quot;text;strokeColor=none;fillColor=none;html=1;fontSize=27;fontStyle=1;verticalAlign=middle;align=center;autosizeText=1;&quot; value=&quot;satp&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;40&quot; width=&quot;160&quot; x=&quot;-180&quot; y=&quot;650&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-50&quot; parent=&quot;1&quot; style=&quot;text;strokeColor=none;fillColor=none;html=1;fontSize=27;fontStyle=1;verticalAlign=middle;align=center;autosizeText=1;&quot; value=&quot;Pagetable&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;40&quot; width=&quot;160&quot; x=&quot;-180&quot; y=&quot;535&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-57&quot; edge=&quot;1&quot; parent=&quot;1&quot; source=&quot;4YYd-5ISIH3eC9KDUPZ9-53&quot; style=&quot;edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;entryX=0;entryY=0.5;entryDx=0;entryDy=0;defaultLabelBackgroundColor=page;&quot; target=&quot;4YYd-5ISIH3eC9KDUPZ9-56&quot;&gt;&#10;          &lt;mxGeometry relative=&quot;1&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-53&quot; parent=&quot;1&quot; style=&quot;rounded=0;whiteSpace=wrap;html=1;&quot; value=&quot;PNN&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;60&quot; width=&quot;120&quot; x=&quot;1240&quot; y=&quot;490&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;        &lt;mxCell id=&quot;4YYd-5ISIH3eC9KDUPZ9-56&quot; parent=&quot;1&quot; style=&quot;rounded=0;whiteSpace=wrap;html=1;&quot; value=&quot;Physical Address&quot; vertex=&quot;1&quot;&gt;&#10;          &lt;mxGeometry height=&quot;60&quot; width=&quot;120&quot; x=&quot;1460&quot; y=&quot;490&quot; as=&quot;geometry&quot; /&gt;&#10;        &lt;/mxCell&gt;&#10;      &lt;/root&gt;&#10;    &lt;/mxGraphModel&gt;&#10;  &lt;/diagram&gt;&#10;&lt;/mxfile&gt;&#10;" onclick="(function(svg){var src=window.event.target||window.event.srcElement;while (src!=null&amp;&amp;src.nodeName.toLowerCase()!='a'){src=src.parentNode;}if(src==null){if(svg.wnd!=null&amp;&amp;!svg.wnd.closed){svg.wnd.focus();}else{var r=function(evt){if(evt.data=='ready'&amp;&amp;evt.source==svg.wnd){svg.wnd.postMessage(decodeURIComponent(svg.getAttribute('content')),'*');window.removeEventListener('message',r);}};window.addEventListener('message',r);svg.wnd=window.open('https://viewer.diagrams.net/?client=1&amp;edit=_blank');}}})(this);"><style type="text/css">@supports (color: light-dark(#000, #fff)) { #ge-svg-SVIfVKwqptDZyk70ip1z { --ge-adaptive-bg: light-dark(#ffffff, var(--ge-dark-color, #121212)); --ge-adaptive-fg: light-dark(#000000, var(--ge-light-color, #ffffff)); } }</style><defs><clipPath id="mx-label-gap-gvtnz"><path clip-rule="evenodd" d="M 222.85 -127 L 741.15 -127 L 741.15 511 L 222.85 511 Z M 468.85 191.41 L 495.15 191.41 L 495.15 204.6 L 468.85 204.6 Z"/></clipPath><clipPath id="mx-label-gap-1v2ech"><path clip-rule="evenodd" d="M 246 -227 L 1184 -227 L 1184 611 L 246 611 Z M 678.85 187.41 L 705.15 187.41 L 705.15 200.6 L 678.85 200.6 Z"/></clipPath></defs><g><g data-cell-id="0"><g data-cell-id="1"><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-31"><g transform="translate(0.5,0.5)" clip-path="url(#mx-label-gap-gvtnz)"><path d="M 480 127 L 480 250.63" fill="none" stroke="#000000" stroke-miterlimit="10" pointer-events="stroke" style="stroke: var(--ge-adaptive-fg, #000000);"/><path d="M 480 255.88 L 476.5 248.88 L 480 250.63 L 483.5 248.88 Z" fill="#000000" stroke="#000000" stroke-miterlimit="10" pointer-events="all" style="fill: var(--ge-adaptive-fg, #000000); stroke: var(--ge-adaptive-fg, #000000);"/></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-32"><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 1px; height: 1px; padding-top: 198px; margin-left: 482px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 11px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; white-space: nowrap; ">index</div></div></div></foreignObject><text x="482" y="201" fill="#000000" font-family="Helvetica" font-size="11px" text-anchor="middle" style="fill: var(--ge-adaptive-fg, #000000);">index</text></switch></g></g></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-1"><g transform="translate(0.5,0.5)"><rect x="420" y="67" width="120" height="60" fill="#ffffff" stroke="#000000" pointer-events="all" style="fill: var(--ge-adaptive-bg, #ffffff); stroke: var(--ge-adaptive-fg, #000000);"/></g><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 118px; height: 1px; padding-top: 97px; margin-left: 421px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 12px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; white-space: normal; word-wrap: normal; ">VPN[2]</div></div></div></foreignObject><text x="480" y="101" fill="#000000" font-family="Helvetica" font-size="12px" text-anchor="middle" style="fill: var(--ge-adaptive-fg, #000000);">VPN[2]</text></switch></g></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-2"><g transform="translate(0.5,0.5)"><rect x="540" y="67" width="120" height="60" fill="#ffffff" stroke="#000000" pointer-events="all" style="fill: var(--ge-adaptive-bg, #ffffff); stroke: var(--ge-adaptive-fg, #000000);"/></g><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 118px; height: 1px; padding-top: 97px; margin-left: 541px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 12px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; white-space: normal; word-wrap: normal; ">VPN[1]</div></div></div></foreignObject><text x="600" y="101" fill="#000000" font-family="Helvetica" font-size="12px" text-anchor="middle" style="fill: var(--ge-adaptive-fg, #000000);">VPN[1]</text></switch></g></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-54"><g transform="translate(0.5,0.5)"><path d="M 720 67 L 720 7 L 1220 7 L 1220 250.63" fill="none" stroke="#000000" stroke-miterlimit="10" pointer-events="stroke" style="stroke: var(--ge-adaptive-fg, #000000);"/><path d="M 1220 255.88 L 1216.5 248.88 L 1220 250.63 L 1223.5 248.88 Z" fill="#000000" stroke="#000000" stroke-miterlimit="10" pointer-events="all" style="fill: var(--ge-adaptive-fg, #000000); stroke: var(--ge-adaptive-fg, #000000);"/></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-4"><g transform="translate(0.5,0.5)"><rect x="660" y="67" width="120" height="60" fill="#ffffff" stroke="#000000" pointer-events="all" style="fill: var(--ge-adaptive-bg, #ffffff); stroke: var(--ge-adaptive-fg, #000000);"/></g><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 118px; height: 1px; padding-top: 97px; margin-left: 661px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 12px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; white-space: normal; word-wrap: normal; ">VPN[0]</div></div></div></foreignObject><text x="720" y="101" fill="#000000" font-family="Helvetica" font-size="12px" text-anchor="middle" style="fill: var(--ge-adaptive-fg, #000000);">VPN[0]</text></switch></g></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-55"><g transform="translate(0.5,0.5)"><path d="M 920 97 L 1740 97 L 1740 370.63" fill="none" stroke="#000000" stroke-miterlimit="10" pointer-events="stroke" style="stroke: var(--ge-adaptive-fg, #000000);"/><path d="M 1740 375.88 L 1736.5 368.88 L 1740 370.63 L 1743.5 368.88 Z" fill="#000000" stroke="#000000" stroke-miterlimit="10" pointer-events="all" style="fill: var(--ge-adaptive-fg, #000000); stroke: var(--ge-adaptive-fg, #000000);"/></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-5"><g transform="translate(0.5,0.5)"><rect x="780" y="67" width="140" height="60" fill="#ffffff" stroke="#000000" pointer-events="all" style="fill: var(--ge-adaptive-bg, #ffffff); stroke: var(--ge-adaptive-fg, #000000);"/></g><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 138px; height: 1px; padding-top: 97px; margin-left: 781px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 12px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; white-space: normal; word-wrap: normal; ">offset</div></div></div></foreignObject><text x="850" y="101" fill="#000000" font-family="Helvetica" font-size="12px" text-anchor="middle" style="fill: var(--ge-adaptive-fg, #000000);">offset</text></switch></g></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-11"><g><rect x="455" y="137" width="50" height="30" fill="none" stroke="none" pointer-events="all"/></g><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 48px; height: 1px; padding-top: 152px; margin-left: 456px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 12px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; white-space: normal; word-wrap: normal; ">9 bits</div></div></div></foreignObject><text x="480" y="156" fill="#000000" font-family="Helvetica" font-size="12px" text-anchor="middle" style="fill: var(--ge-adaptive-fg, #000000);">9 bits</text></switch></g></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-12"><g><rect x="695" y="137" width="50" height="30" fill="none" stroke="none" pointer-events="all"/></g><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 48px; height: 1px; padding-top: 152px; margin-left: 696px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 12px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; white-space: normal; word-wrap: normal; ">9 bits</div></div></div></foreignObject><text x="720" y="156" fill="#000000" font-family="Helvetica" font-size="12px" text-anchor="middle" style="fill: var(--ge-adaptive-fg, #000000);">9 bits</text></switch></g></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-40"><g transform="translate(0.5,0.5)" clip-path="url(#mx-label-gap-1v2ech)"><path d="M 600 127 L 600 192 L 830 192 L 830 250.63" fill="none" stroke="#000000" stroke-miterlimit="10" pointer-events="stroke" style="stroke: var(--ge-adaptive-fg, #000000);"/><path d="M 830 255.88 L 826.5 248.88 L 830 250.63 L 833.5 248.88 Z" fill="#000000" stroke="#000000" stroke-miterlimit="10" pointer-events="all" style="fill: var(--ge-adaptive-fg, #000000); stroke: var(--ge-adaptive-fg, #000000);"/></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-41"><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 1px; height: 1px; padding-top: 194px; margin-left: 692px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 11px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; white-space: nowrap; ">index</div></div></div></foreignObject><text x="692" y="197" fill="#000000" font-family="Helvetica" font-size="11px" text-anchor="middle" style="fill: var(--ge-adaptive-fg, #000000);">index</text></switch></g></g></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-13"><g><rect x="575" y="137" width="50" height="30" fill="none" stroke="none" pointer-events="all"/></g><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 48px; height: 1px; padding-top: 152px; margin-left: 576px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 12px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; white-space: normal; word-wrap: normal; ">9 bits</div></div></div></foreignObject><text x="600" y="156" fill="#000000" font-family="Helvetica" font-size="12px" text-anchor="middle" style="fill: var(--ge-adaptive-fg, #000000);">9 bits</text></switch></g></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-16"><g><rect x="820" y="137" width="60" height="30" fill="none" stroke="none" pointer-events="all"/></g><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 58px; height: 1px; padding-top: 152px; margin-left: 821px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 12px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; white-space: normal; word-wrap: normal; ">12 bits</div></div></div></foreignObject><text x="850" y="156" fill="#000000" font-family="Helvetica" font-size="12px" text-anchor="middle" style="fill: var(--ge-adaptive-fg, #000000);">12 bits</text></switch></g></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-17"><g transform="translate(0.5,0.5)"><rect x="0" y="67" width="420" height="60" fill="#ffffff" stroke="#000000" pointer-events="all" style="fill: var(--ge-adaptive-bg, #ffffff); stroke: var(--ge-adaptive-fg, #000000);"/></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-18"><g><rect x="0" y="7" width="170" height="50" fill="none" stroke="none" pointer-events="all"/></g><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 1px; height: 1px; padding-top: 32px; margin-left: 85px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 22px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; font-weight: bold; white-space: nowrap; ">Virtual Address</div></div></div></foreignObject><text x="85" y="39" fill="#000000" font-family="Helvetica" font-size="22px" text-anchor="middle" font-weight="bold" style="fill: var(--ge-adaptive-fg, #000000);">Virtual Address</text></switch></g></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-19"><g><rect x="165" y="137" width="60" height="30" fill="none" stroke="none" pointer-events="all"/></g><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 58px; height: 1px; padding-top: 152px; margin-left: 166px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 12px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; white-space: normal; word-wrap: normal; ">25 bits</div></div></div></foreignObject><text x="195" y="156" fill="#000000" font-family="Helvetica" font-size="12px" text-anchor="middle" style="fill: var(--ge-adaptive-fg, #000000);">25 bits</text></switch></g></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-47"><g transform="translate(0.5,0.5)"><path d="M 220 442 L 260 442 L 260 407 L 293.63 407" fill="none" stroke="#000000" stroke-miterlimit="10" pointer-events="stroke" style="stroke: var(--ge-adaptive-fg, #000000);"/><path d="M 298.88 407 L 291.88 410.5 L 293.63 407 L 291.88 403.5 Z" fill="#000000" stroke="#000000" stroke-miterlimit="10" pointer-events="all" style="fill: var(--ge-adaptive-fg, #000000); stroke: var(--ge-adaptive-fg, #000000);"/></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-21"><g transform="translate(0.5,0.5)"><rect x="20" y="377" width="200" height="130" fill="#ffffff" stroke="#000000" pointer-events="all" style="fill: var(--ge-adaptive-bg, #ffffff); stroke: var(--ge-adaptive-fg, #000000);"/></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-42"><g transform="translate(0.5,0.5)"><path d="M 600 407 L 673.63 407" fill="none" stroke="#000000" stroke-miterlimit="10" pointer-events="stroke" style="stroke: var(--ge-adaptive-fg, #000000);"/><path d="M 678.88 407 L 671.88 410.5 L 673.63 407 L 671.88 403.5 Z" fill="#000000" stroke="#000000" stroke-miterlimit="10" pointer-events="all" style="fill: var(--ge-adaptive-fg, #000000); stroke: var(--ge-adaptive-fg, #000000);"/></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-22"><g transform="translate(0.5,0.5)"><rect x="300" y="257" width="300" height="300" fill="#ffffff" stroke="#000000" pointer-events="all" style="fill: var(--ge-adaptive-bg, #ffffff); stroke: var(--ge-adaptive-fg, #000000);"/></g><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 298px; height: 1px; padding-top: 407px; margin-left: 301px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 12px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; white-space: normal; word-wrap: normal; "><span style="font-size: 25px;">Page of PTE</span></div></div></div></foreignObject><text x="450" y="411" fill="#000000" font-family="Helvetica" font-size="12px" text-anchor="middle" style="fill: var(--ge-adaptive-fg, #000000);">Page of PTE</text></switch></g></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-44"><g transform="translate(0.5,0.5)"><path d="M 980 407 L 1063.63 407" fill="none" stroke="#000000" stroke-miterlimit="10" pointer-events="stroke" style="stroke: var(--ge-adaptive-fg, #000000);"/><path d="M 1068.88 407 L 1061.88 410.5 L 1063.63 407 L 1061.88 403.5 Z" fill="#000000" stroke="#000000" stroke-miterlimit="10" pointer-events="all" style="fill: var(--ge-adaptive-fg, #000000); stroke: var(--ge-adaptive-fg, #000000);"/></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-33"><g transform="translate(0.5,0.5)"><rect x="680" y="257" width="300" height="300" fill="#ffffff" stroke="#000000" pointer-events="all" style="fill: var(--ge-adaptive-bg, #ffffff); stroke: var(--ge-adaptive-fg, #000000);"/></g><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 298px; height: 1px; padding-top: 407px; margin-left: 681px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 12px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; white-space: normal; word-wrap: normal; "><span style="font-size: 25px;">Page of PTE</span></div></div></div></foreignObject><text x="830" y="411" fill="#000000" font-family="Helvetica" font-size="12px" text-anchor="middle" style="fill: var(--ge-adaptive-fg, #000000);">Page of PTE</text></switch></g></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-52"><g transform="translate(0.5,0.5)"><path d="M 1370 407 L 1453.63 407" fill="none" stroke="#000000" stroke-miterlimit="10" pointer-events="stroke" style="stroke: var(--ge-adaptive-fg, #000000);"/><path d="M 1458.88 407 L 1451.88 410.5 L 1453.63 407 L 1451.88 403.5 Z" fill="#000000" stroke="#000000" stroke-miterlimit="10" pointer-events="all" style="fill: var(--ge-adaptive-fg, #000000); stroke: var(--ge-adaptive-fg, #000000);"/></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-43"><g transform="translate(0.5,0.5)"><rect x="1070" y="257" width="300" height="300" fill="#ffffff" stroke="#000000" pointer-events="all" style="fill: var(--ge-adaptive-bg, #ffffff); stroke: var(--ge-adaptive-fg, #000000);"/></g><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 298px; height: 1px; padding-top: 407px; margin-left: 1071px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 12px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; white-space: normal; word-wrap: normal; "><span style="font-size: 25px;">Page of PTE</span></div></div></div></foreignObject><text x="1220" y="411" fill="#000000" font-family="Helvetica" font-size="12px" text-anchor="middle" style="fill: var(--ge-adaptive-fg, #000000);">Page of PTE</text></switch></g></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-49"><g><rect x="40" y="537" width="160" height="40" fill="none" stroke="none" pointer-events="all"/></g><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 1px; height: 1px; padding-top: 557px; margin-left: 120px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 27px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; font-weight: bold; white-space: nowrap; ">satp</div></div></div></foreignObject><text x="120" y="565" fill="#000000" font-family="Helvetica" font-size="27px" text-anchor="middle" font-weight="bold" style="fill: var(--ge-adaptive-fg, #000000);">satp</text></switch></g></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-50"><g><rect x="40" y="422" width="160" height="40" fill="none" stroke="none" pointer-events="all"/></g><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 1px; height: 1px; padding-top: 442px; margin-left: 120px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 27px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; font-weight: bold; white-space: nowrap; ">Pagetable</div></div></div></foreignObject><text x="120" y="450" fill="#000000" font-family="Helvetica" font-size="27px" text-anchor="middle" font-weight="bold" style="fill: var(--ge-adaptive-fg, #000000);">Pagetable</text></switch></g></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-57"><g transform="translate(0.5,0.5)"><path d="M 1580 407 L 1673.63 407" fill="none" stroke="#000000" stroke-miterlimit="10" pointer-events="stroke" style="stroke: var(--ge-adaptive-fg, #000000);"/><path d="M 1678.88 407 L 1671.88 410.5 L 1673.63 407 L 1671.88 403.5 Z" fill="#000000" stroke="#000000" stroke-miterlimit="10" pointer-events="all" style="fill: var(--ge-adaptive-fg, #000000); stroke: var(--ge-adaptive-fg, #000000);"/></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-53"><g transform="translate(0.5,0.5)"><rect x="1460" y="377" width="120" height="60" fill="#ffffff" stroke="#000000" pointer-events="all" style="fill: var(--ge-adaptive-bg, #ffffff); stroke: var(--ge-adaptive-fg, #000000);"/></g><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 118px; height: 1px; padding-top: 407px; margin-left: 1461px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 12px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; white-space: normal; word-wrap: normal; ">PNN</div></div></div></foreignObject><text x="1520" y="411" fill="#000000" font-family="Helvetica" font-size="12px" text-anchor="middle" style="fill: var(--ge-adaptive-fg, #000000);">PNN</text></switch></g></g></g><g data-cell-id="4YYd-5ISIH3eC9KDUPZ9-56"><g transform="translate(0.5,0.5)"><rect x="1680" y="377" width="120" height="60" fill="#ffffff" stroke="#000000" pointer-events="all" style="fill: var(--ge-adaptive-bg, #ffffff); stroke: var(--ge-adaptive-fg, #000000);"/></g><g><g><switch><foreignObject style="overflow: visible; text-align: left;" pointer-events="none" width="100%" height="100%" requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"><div xmlns="http://www.w3.org/1999/xhtml" style="display: flex; align-items: unsafe center; justify-content: unsafe center; width: 118px; height: 1px; padding-top: 407px; margin-left: 1681px;"><div style="box-sizing: border-box; font-size: 0; text-align: center; color: #000000; "><div style="display: inline-block; font-size: 12px; font-family: Helvetica; color: var(--ge-adaptive-fg, #000000); line-height: 1.2; pointer-events: all; white-space: normal; word-wrap: normal; ">Physical Address</div></div></div></foreignObject><text x="1740" y="411" fill="#000000" font-family="Helvetica" font-size="12px" text-anchor="middle" style="fill: var(--ge-adaptive-fg, #000000);">Physical Address</text></switch></g></g></g></g></g></g><switch><g requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility"/><a transform="translate(0,-5)" xlink:href="https://www.drawio.com/doc/faq/svg-export-text-problems" target="_blank"><text text-anchor="middle" font-size="10px" x="50%" y="100%">Text is not SVG - cannot display</text></a></switch></svg>

## PTE

PTE 即 Page Table Entry 译为页表项，每个 PTE 占 8 个字节。PTE 是页表的基本组成单元

PTE 是一个 64 位的整数，但 64 并非全部使用，部分留作未来扩展，有效的主要由两部分组成。

1. PPN(Physical Page Number)
PPN 是物理页号，占 44 位，这是 PTE 的核心，存储着映射的物理页的起始地址

2. Flags
Flags 记着该页的访问权限和状态，其中被 xv6 系统使用的有：
- <u>**V**</u> 第零位，作为有效位
- <u>**R**</u> 第一位，作为可读权限位
- <u>**W**</u> 第二位，作为可写权限位
- <u>**X**</u> 第三位，作为可执行权限位
- <u>**U**</u> 第四位，作为用户态权限位

xv6 定义了一些宏于 `kernel/riscv.h`，以方便访问

```C
#define PTE_V (1L << 0) // valid
#define PTE_R (1L << 1)
#define PTE_W (1L << 2)
#define PTE_X (1L << 3)
#define PTE_U (1L << 4) // user can access
```

另外还有 `PTE_G`（标记全局映射），`PTE_A`（访问位）和 `PTE_D`（脏位），xv6 使用较少

> 当 `PTE` 表示的下一级索引而非叶子时，标志位 `V` 位为 1，`R/W/X` 全为 0，这也是非叶子 PTE 的标志

当访问虚拟地址时，通过页表将虚拟地址映射为物理地址

$$

Physical Address(56bits) = PPN(44bits) + Offset(12bits)

$$

## `walk` 函数

`walk` 函数位于 `kernel/vm.c` 中，其主要作用就是按照三级索引下降，最终返回叶子 PTE 的指针

```C
// Return the address of the PTE in page table pagetable
// that corresponds to virtual address va.  If alloc!=0,
// create any required page-table pages.
//
// The risc-v Sv39 scheme has three levels of page-table
// pages. A page-table page contains 512 64-bit PTEs.
// A 64-bit virtual address is split into five fields:
//   39..63 -- must be zero.
//   30..38 -- 9 bits of level-2 index.
//   21..29 -- 9 bits of level-1 index.
//   12..20 -- 9 bits of level-0 index.
//    0..11 -- 12 bits of byte offset within the page.
pte_t * walk(pagetable_t pagetable, uint64 va, int alloc)
{
    if (va >= MAXVA) //判断传入的虚拟地址是否超过最大虚拟地址
        panic("walk"); //如果超过就触发恐慌
        //遍历三级索引
    for (int level = 2; level > 0; level--) {
        //提取索引
        pte_t *pte = &pagetable[PX(level, va)];
        //检查有效位
        if (*pte & PTE_V) {
        //将PTE转化为物理地址 
        pagetable = (pagetable_t)PTE2PA(*pte);

    #ifdef LAB_PGTBL
        if (PTE_LEAF(*pte)) {
            return pte;
        }
    #endif
        //有效位为0，判断是否分配新的物理页
        } else {
            //只查找，不分配
        if (!alloc || (pagetable = (pde_t *)kalloc()) == 0)
            return 0;
            //缺失是分配新的物理页
        memset(pagetable, 0, PGSIZE);
        *pte = PA2PTE(pagetable) | PTE_V;
        }

    }
    //返回物理页号
    return &pagetable[PX(0, va)];
    }
```

其中：

`PX` 宏定义在 `kernel/riscv.h` 中，用于提取每一级 VPN（Virtual Page Number），即每一级索引

```C
// extract the three 9-bit page table indices from a virtual address.
#define PXMASK         0x1FF // 9 bits
#define PXSHIFT(level) (PGSHIFT + (9 * (level)))
#define PX(level, va)  ((((uint64)(va)) >> PXSHIFT(level)) & PXMASK)
```

`PA2PTE` 与 `PTE2PA` 是 PTE 与物理地址互相转化的工具(这里的 `two` 是 `to`)，同样定义在 `kernel/riscv.h` 中

```C
// shift a physical address to the right place for a PTE.
#define PA2PTE(pa) ((((uint64)pa) >> 12) << 10)

#define PTE2PA(pte) (((pte) >> 10) << 12)
```

转化原理

**PTE**与**PA**结构如下

<div style="font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 13px; max-width: 800px; margin: 20px 0; line-height: 1.5; color: inherit;">

  <!-- ================= 物理地址 PA ================= -->

  <div style="font-weight: 700; margin-bottom: 8px; font-size: 14px; opacity: 0.9;">
    物理地址 PA（56 位）
  </div>
  
  <div style="display: grid; grid-template-columns: 44fr 12fr; border: 1px solid rgba(148, 163, 184, 0.5); border-radius: 6px; overflow: hidden; height: 42px; text-align: center; font-weight: 600;">
    <div style="display: flex; align-items: center; justify-content: center; background: rgba(96, 165, 250, 0.15); color: #60a5fa; border-right: 1px solid rgba(148, 163, 184, 0.5);">
      PPN (44 位)
    </div>
    <div style="display: flex; align-items: center; justify-content: center; background: rgba(74, 222, 128, 0.15); color: #4ade80;">
      Offset (12 位)
    </div>
  </div>
  <div style="display: grid; grid-template-columns: 44fr 12fr; text-align: center; font-size: 11px; opacity: 0.6; margin-top: 4px; margin-bottom: 28px;">
    <div>bit 55 … 12</div>
    <div>bit 11 … 0</div>
  </div>

  <!-- ================= 页表项 PTE ================= -->

  <div style="font-weight: 700; margin-bottom: 8px; font-size: 14px; opacity: 0.9;">
    页表项 PTE（64 位）
  </div>
  
  <!-- 使用 11 列的 Grid，完美分配宽度比例：10, 44, 2, 1x8 -->

  <div style="display: grid; grid-template-columns: 10fr 44fr 2fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr; border: 1px solid rgba(148, 163, 184, 0.5); border-radius: 6px; overflow: hidden; height: 42px; text-align: center; font-weight: 600; font-size: 12px;">
    <!-- Reserved (10位) -->
    <div style="display: flex; align-items: center; justify-content: center; background: rgba(148, 163, 184, 0.1); color: rgba(148, 163, 184, 1); border-right: 1px solid rgba(148, 163, 184, 0.3);">
      Resv
    </div>
    <!-- PPN (44位) -->
    <div style="display: flex; align-items: center; justify-content: center; background: rgba(96, 165, 250, 0.15); color: #60a5fa; border-right: 1px solid rgba(148, 163, 184, 0.3);">
      PPN (44 位)
    </div>
    <!-- RSW (2位) -->
    <div style="display: flex; align-items: center; justify-content: center; background: rgba(192, 132, 252, 0.15); color: #c084fc; border-right: 1px solid rgba(148, 163, 184, 0.3);">
      RSW
    </div>
    <!-- D A G U X W R V (各1位) -->
    <div style="display: flex; align-items: center; justify-content: center; background: rgba(239, 68, 68, 0.15); color: #ef4444; border-right: 1px solid rgba(148, 163, 184, 0.3);">D</div>
    <div style="display: flex; align-items: center; justify-content: center; background: rgba(249, 115, 22, 0.15); color: #f97316; border-right: 1px solid rgba(148, 163, 184, 0.3);">A</div>
    <div style="display: flex; align-items: center; justify-content: center; background: rgba(234, 179, 8, 0.15); color: #eab308; border-right: 1px solid rgba(148, 163, 184, 0.3);">G</div>
    <div style="display: flex; align-items: center; justify-content: center; background: rgba(132, 204, 22, 0.15); color: #84cc16; border-right: 1px solid rgba(148, 163, 184, 0.3);">U</div>
    <div style="display: flex; align-items: center; justify-content: center; background: rgba(20, 184, 166, 0.15); color: #14b8a6; border-right: 1px solid rgba(148, 163, 184, 0.3);">X</div>
    <div style="display: flex; align-items: center; justify-content: center; background: rgba(6, 182, 212, 0.15); color: #06b6d4; border-right: 1px solid rgba(148, 163, 184, 0.3);">W</div>
    <div style="display: flex; align-items: center; justify-content: center; background: rgba(59, 130, 246, 0.15); color: #3b82f6; border-right: 1px solid rgba(148, 163, 184, 0.3);">R</div>
    <div style="display: flex; align-items: center; justify-content: center; background: rgba(168, 85, 247, 0.15); color: #a855f7;">V</div>
  </div>
  
  <!-- PTE 下方标尺 -->

  <div style="display: grid; grid-template-columns: 10fr 44fr 2fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr; text-align: center; font-size: 11px; opacity: 0.6; margin-top: 4px;">
    <div>63…54</div>
    <div>53…10</div>
    <div>9-8</div>
    <div style="grid-column: span 8; text-align: right; padding-right: 4px;">7 … 0</div>
  </div>

  <div style="margin-top: 24px; font-size: 13px; padding: 12px 16px; background: rgba(59, 130, 246, 0.08); border-left: 4px solid #3b82f6; border-radius: 0 6px 6px 0;">
    <span style="color: #60a5fa; font-weight: 700;">PPN</span> 在 PA 里从 <b>bit 12</b> 开始，在 PTE 里从 <b>bit 10</b> 开始 —— 中间差 <b>2 位</b>。这就是为什么提取时 `>>10`，放回时 `<<12`
  </div>

</div>

## `mappages` 函数

`mappages` 用于建立 物理内存 与虚拟地址之间的联系

```C
// Create PTEs for virtual addresses starting at va that refer to
// physical addresses starting at pa.
// va and size MUST be page-aligned.
// Returns 0 on success, -1 if walk() couldn't
// allocate a needed page-table page.
int
mappages(pagetable_t pagetable, uint64 va, 
        uint64 size, uint64 pa, int perm)
{
    uint64 a, last;
    pte_t *pte;
    //检查对齐
    if ((va % PGSIZE) != 0)
        panic("mappages: va not aligned");

    if ((size % PGSIZE) != 0)
        panic("mappages: size not aligned");

    if (size == 0)
        panic("mappages: size");

    a = va;
    last = va + size - PGSIZE;
    //for循环实现批量映射
    for (;;) {
        if ((pte = walk(pagetable, a, 1)) == 0)
            return -1;
        if (*pte & PTE_V)
            panic("mappages: remap");
        //将地址和权限写入pte
        *pte = PA2PTE(pa) | perm | PTE_V;

        if (a == last)
            break;
        //移动至下一页
        a += PGSIZE;
        pa += PGSIZE;
    }
    return 0;
}
```

## 用户地址空间与内核地址空间

用户地址空间

<div style="padding: 32px 24px; border-radius: 12px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; color: #e0e0e0; max-width: 500px; margin: 24px auto; box-sizing: border-box;">
  <div style="text-align: center; font-weight: 600; font-size: 18px; margin-bottom: 28px; color: #e0e0e0; letter-spacing: 0.5px;">
    xv6 用户地址空间布局
  </div>
  <div style="display: flex; flex-direction: column; font-size: 14px; position: relative;">
    <div style="display: flex;">
      <!-- 左侧地址标签栏 (绝对定位精准对齐右侧加高后的区块) -->
      <div style="width: 110px; flex: none; position: relative; padding-right: 16px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; color: #888; text-align: right;">
        <div style="position: absolute; top: 0; right: 16px; transform: translateY(-50%);">MAXVA</div>
        <div style="position: absolute; top: 75px; right: 16px; transform: translateY(-50%);">TRAMPOLINE</div>
        <div style="position: absolute; top: 150px; right: 16px; transform: translateY(-50%);">TRAPFRAME</div>
        <div style="position: absolute; top: 385px; right: 16px; transform: translateY(-50%);">p-&gt;sz</div>
        <div style="position: absolute; bottom: 0; right: 16px; transform: translateY(50%);">0</div>
      </div>
      <!-- 右侧内存区块 -->
      <div style="flex: 1; display: flex; flex-direction: column; border: 1px solid #444; border-radius: 8px; overflow: hidden; background-color: #2b2b36;">
        <div style="height: 75px; display: flex; align-items: center; justify-content: space-between; padding: 0 16px; background-color: #1a2d3d; border-bottom: 1px solid #444;">
          <span style="font-weight: 600; color: #6da3ef; font-size: 14px;">trampoline</span>
          <span style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; color: #6da3ef; opacity: 0.8;">内核跳板代码</span>
        </div>
        <div style="height: 75px; display: flex; align-items: center; justify-content: space-between; padding: 0 16px; background-color: #2d1a22; border-bottom: 1px solid #444;">
          <span style="font-weight: 600; color: #e57e96; font-size: 14px;">trapframe</span>
          <span style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; color: #e57e96; opacity: 0.8;">保存用户上下文</span>
        </div>
        <div style="height: 75px; display: flex; align-items: center; justify-content: space-between; padding: 0 16px; background-color: #261e35; border-bottom: 1px solid #444;">
          <span style="font-weight: 600; color: #b380c9; font-size: 14px;">用户栈 stack</span>
          <span style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; color: #b380c9; opacity: 0.8;">向低地址增长</span>
        </div>
        <div style="height: 40px; display: flex; align-items: center; justify-content: space-between; padding: 0 16px; background: repeating-linear-gradient(45deg, #2a1818, #2a1818 6px, #201212 6px, #201212 12px); border-bottom: 1px solid #444;">
          <span style="font-weight: 600; color: #e55e5e; font-size: 13px;">guard page</span>
          <span style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; color: #e55e5e; opacity: 0.8;">不可访问</span>
        </div>
        <div style="height: 120px; display: flex; flex-direction: column; justify-content: center; align-items: center; background-color: #2b2416; border-bottom: 1px solid #444;">
          <span style="font-weight: 600; color: #d9a358; margin-bottom: 6px; font-size: 14px;">heap (堆)</span>
          <span style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; color: #d9a358; opacity: 0.8;">↑ sbrk() 向上增长</span>
        </div>
        <div style="height: 75px; display: flex; align-items: center; justify-content: space-between; padding: 0 16px; background-color: #182e1d; border-bottom: 1px solid #444;">
          <span style="font-weight: 600; color: #86c984; font-size: 14px;">data (.data + .bss)</span>
          <span style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; color: #86c984; opacity: 0.8;">全局/静态变量</span>
        </div>
        <div style="height: 75px; display: flex; align-items: center; justify-content: space-between; padding: 0 16px; background-color: #1a2436;">
          <span style="font-weight: 600; color: #7b9ff2; font-size: 14px;">text (代码段)</span>
          <span style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; color: #7b9ff2; opacity: 0.8;">只读、可执行</span>
        </div>
      </div>
    </div>
  </div>
  <div style="margin-top: 24px; font-size: 12px; color: #888; line-height: 1.6; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; border-top: 1px solid #333; padding-top: 16px;">
    <div style="margin-top: 10px; opacity: 0.7;">* 各段高度仅为示意，实际依赖页面（PGSIZE）对齐。</div>
  </div>
</div>

### 区域功能详解

<div style="max-width:860px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;font-size:14px;line-height:1.7;">
<div style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11px;letter-spacing:.12em;opacity:.55;margin-bottom:12px;">进程地址空间布局 · 低地址 ↑ 高地址</div>
<div style="display:flex;flex-wrap:wrap;gap:14px;padding:12px 16px;margin-bottom:10px;border:1px solid rgba(148,163,184,.3);border-left:4px solid #c0392b;border-radius:10px;"><div style="flex:0 0 150px;"><div style="font-family:ui-monospace,Menlo,monospace;font-size:15px;font-weight:700;color:#c0392b;">text</div><div style="font-size:12px;opacity:.55;">代码段 · R-X</div></div><div style="flex:1 1 320px;">实际上是编译后的机器指令，<strong>只读、可执行</strong>，<code>pc</code> 所指向的常常就是这个区域。值得了解的是，在 RISC-V 中许多指令占 <strong>4 字节</strong>，而在 x86 中许多指令占 <strong>2 字节</strong>。</div></div>
<div style="display:flex;flex-wrap:wrap;gap:14px;padding:12px 16px;margin-bottom:10px;border:1px solid rgba(148,163,184,.3);border-left:4px solid #b8860b;border-radius:10px;"><div style="flex:0 0 150px;"><div style="font-family:ui-monospace,Menlo,monospace;font-size:15px;font-weight:700;color:#b8860b;">rodata</div><div style="font-size:12px;opacity:.55;">只读数据段 · R--</div></div><div style="flex:1 1 320px;">存储着只读数据，夹在 <code>text</code> 和 <code>data</code> 之间（图中未画出）。</div></div>
<div style="display:flex;flex-wrap:wrap;gap:14px;padding:12px 16px;margin-bottom:10px;border:1px solid rgba(148,163,184,.3);border-left:4px solid #0e7490;border-radius:10px;"><div style="flex:0 0 150px;"><div style="font-family:ui-monospace,Menlo,monospace;font-size:15px;font-weight:700;color:#0e7490;">data</div><div style="font-size:12px;opacity:.55;">数据段 · RW-</div></div><div style="flex:1 1 320px;">包括 <code>.data</code> 和 <code>.bss</code>：<code>.data</code> 是<strong>已初始化</strong>的数据，<code>.bss</code> 是<strong>未初始化或初始化为 0</strong> 的数据。</div></div>
<div style="display:flex;flex-wrap:wrap;gap:14px;padding:12px 16px;margin-bottom:10px;border:1px solid rgba(148,163,184,.3);border-left:4px solid #1d6fd0;border-radius:10px;"><div style="flex:0 0 150px;"><div style="font-family:ui-monospace,Menlo,monospace;font-size:15px;font-weight:700;color:#1d6fd0;">heap</div><div style="font-size:12px;opacity:.55;">堆区 · RW-</div></div><div style="flex:1 1 320px;">向<strong>高地址</strong>方向增长，使用 <code>.sbrk()</code> 增大或缩小。</div></div>
<div style="display:flex;flex-wrap:wrap;gap:14px;padding:12px 16px;margin-bottom:10px;border:1px solid rgba(148,163,184,.3);border-left:4px solid #c62828;border-radius:10px;"><div style="flex:0 0 150px;"><div style="font-family:ui-monospace,Menlo,monospace;font-size:15px;font-weight:700;color:#c62828;">guard page</div><div style="font-size:12px;opacity:.55;">保护页 · ---</div></div><div style="flex:1 1 320px;"><strong>不可访问</strong>，访问此区域时触发缺页异常（Page Fault），内核杀死该进程。常用来检测栈溢出；当然，当堆区过高时也会访问到这个区域。</div></div>
<div style="display:flex;flex-wrap:wrap;gap:14px;padding:12px 16px;margin-bottom:10px;border:1px solid rgba(148,163,184,.3);border-left:4px solid #7c3aed;border-radius:10px;"><div style="flex:0 0 150px;"><div style="font-family:ui-monospace,Menlo,monospace;font-size:15px;font-weight:700;color:#7c3aed;">stack</div><div style="font-size:12px;opacity:.55;">栈 · RW-</div></div><div style="flex:1 1 320px;">可以说是最重要且最容易出错的区域之一，向<strong>低地址</strong>增长。值得一提的是，xv6 的栈相当小，可能申请 4096 个 bytes 就爆栈了。</div></div>
<div style="display:flex;flex-wrap:wrap;gap:14px;padding:12px 16px;margin-bottom:10px;border:1px solid rgba(148,163,184,.3);border-left:4px solid #c2570c;border-radius:10px;"><div style="flex:0 0 150px;"><div style="font-family:ui-monospace,Menlo,monospace;font-size:15px;font-weight:700;color:#c2570c;">trapframe</div><div style="font-size:12px;opacity:.55;">陷阱帧 · RW-</div></div><div style="flex:1 1 320px;">保存系统调用时的上下文，在系统调用的 Lab 中已详细了解了该区域。每个 <code>struct proc</code> 都有一个 <code>trapframe</code> 字段，用于访问该进程上下文内容。</div></div>
<div style="display:flex;flex-wrap:wrap;gap:14px;padding:12px 16px;margin-bottom:10px;border:1px solid rgba(148,163,184,.3);border-left:4px solid #15803d;border-radius:10px;"><div style="flex:0 0 150px;"><div style="font-family:ui-monospace,Menlo,monospace;font-size:15px;font-weight:700;color:#15803d;">trampoline</div><div style="font-size:12px;opacity:.55;">跳板页 · R-X</div></div><div style="flex:1 1 320px;">保存着系统调用时的内核跳转机器指令，也就是 <code>trampoline.S</code> 中所呈现的汇编指令。它同时被映射在用户页表和内核页表的同一虚拟地址上，因为陷入内核态时也需要访问该区域</div></div>
</div>

---

### 内核地址空间

<div style="width: 100%; overflow-x: auto;">
  <div style="width: 800px; height: 800px;">
    <div style="padding: 32px 24px; border-radius: 12px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; color: #e0e0e0; max-width: 560px; margin: 24px auto;  box-sizing: border-box; position: relative;">

  <div style="text-align: center; font-weight: 600; font-size: 18px; margin-bottom: 24px; color: #e0e0e0; letter-spacing: 0.5px;">
    xv6 内核地址空间 (虚拟 &rarr; 物理映射)
  </div>
  <div style="position: relative; width: 100%; height: 780px; font-size: 12px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;">
    <!-- 顶部标题 -->
    <div style="position: absolute; top: 0; left: 0; width: 180px; text-align: center; font-weight: 600; font-size: 14px; color: #888;">Virtual Addresses</div>
    <div style="position: absolute; top: 0; right: 0; width: 180px; text-align: center; font-weight: 600; font-size: 14px; color: #888;">Physical Addresses</div>
    <!-- 左侧地址标签 -->
    <div style="position: absolute; top: 20px; left: -80px; width: 70px; text-align: right; color: #888; transform: translateY(-50%);">MAXVA<br>(0x4000000000)</div>
    <div style="position: absolute; top: 260px; left: -80px; width: 70px; text-align: right; color: #888; transform: translateY(-50%); line-height: 1.2;">PHYSTOP<br>(0x88000000)</div>
    <div style="position: absolute; top: 440px; left: -80px; width: 70px; text-align: right; color: #888; transform: translateY(-50%); line-height: 1.2;">KERNBASE<br>(0x80000000)</div>
    <div style="position: absolute; top: 540px; left: -80px; width: 70px; text-align: right; color: #888; transform: translateY(-50%);">0x10001000</div>
    <div style="position: absolute; top: 570px; left: -80px; width: 70px; text-align: right; color: #888; transform: translateY(-50%);">0x10000000</div>
    <div style="position: absolute; top: 600px; left: -80px; width: 70px; text-align: right; color: #888; transform: translateY(-50%);">0x0C000000</div>
    <div style="position: absolute; bottom: 0; left: -80px; width: 70px; text-align: right; color: #888;">0</div>
    <!-- 右侧地址标签 -->
    <div style="position: absolute; top: 20px; right: -80px; width: 70px; text-align: left; color: #888; transform: translateY(-50%);">2^56-1</div>
    <div style="position: absolute; top: 260px; right: -80px; width: 70px; text-align: left; color: #888; transform: translateY(-50%);">0x88000000</div>
    <div style="position: absolute; top: 440px; right: -80px; width: 70px; text-align: left; color: #888; transform: translateY(-50%);">0x80000000</div>
    <div style="position: absolute; top: 635px; right: -80px; width: 70px; text-align: left; color: #888; transform: translateY(-50%);">0x02000000</div>
    <div style="position: absolute; top: 715px; right: -80px; width: 70px; text-align: left; color: #888; transform: translateY(-50%);">0x1000</div>
    <div style="position: absolute; bottom: 0; right: -80px; width: 70px; text-align: left; color: #888;">0</div>
    <!-- 左侧虚拟区块 -->
    <div style="position: absolute; top: 20px; left: 0; width: 180px; height: 36px; background-color: #1a2d3d; border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #6da3ef;">Trampoline</div>
    <div style="position: absolute; top: 60px; left: 0; width: 180px; height: 20px; background: repeating-linear-gradient(45deg, #2a1818, #2a1818 6px, #201212 6px, #201212 12px); border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #e55e5e; font-size: 11px;">Guard page</div>
    <div style="position: absolute; top: 84px; left: 0; width: 180px; height: 36px; background-color: #261e35; border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #b380c9;">Kstack 0</div>
    <div style="position: absolute; top: 124px; left: 0; width: 180px; height: 20px; background: repeating-linear-gradient(45deg, #2a1818, #2a1818 6px, #201212 6px, #201212 12px); border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #e55e5e; font-size: 11px;">Guard page</div>
    <div style="position: absolute; top: 148px; left: 0; width: 180px; height: 36px; background-color: #261e35; border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #b380c9;">Kstack 1</div>
    <div style="position: absolute; top: 188px; left: 0; width: 180px; height: 20px; display: flex; align-items: center; justify-content: center; color: #888; font-size: 16px; letter-spacing: 2px;">...</div>
    <div style="position: absolute; top: 260px; left: 0; width: 180px; height: 100px; background-color: #2b2416; border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #d9a358;">Free memory</div>
    <div style="position: absolute; top: 364px; left: 0; width: 180px; height: 40px; background-color: #182e1d; border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #86c984;">Kernel data</div>
    <div style="position: absolute; top: 408px; left: 0; width: 180px; height: 40px; background-color: #1a2436; border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #7b9ff2;">Kernel text</div>
    <div style="position: absolute; top: 540px; left: 0; width: 180px; height: 26px; background-color: #2b2b36; border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #ccc;">VIRTIO disk</div>
    <div style="position: absolute; top: 570px; left: 0; width: 180px; height: 26px; background-color: #2b2b36; border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #ccc;">UART0</div>
    <div style="position: absolute; top: 600px; left: 0; width: 180px; height: 26px; background-color: #2b2b36; border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #ccc;">PLIC</div>
    <!-- 右侧物理区块 -->
    <div style="position: absolute; top: 20px; right: 0; width: 180px; height: 236px; background-color: #2b2b36; border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #888;">Unused</div>
    <div style="position: absolute; top: 260px; right: 0; width: 180px; height: 176px; background-color: #2b2416; border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #d9a358;">Physical memory (RAM)</div>
    <div style="position: absolute; top: 440px; right: 0; width: 180px; height: 96px; background-color: #2b2b36; border: 1px solid #444; border-radius: 4px; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #888; text-align: center; line-height: 1.4;">Unused<br>and other I/O devices</div>
    <div style="position: absolute; top: 540px; right: 0; width: 180px; height: 26px; background-color: #2b2b36; border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #ccc;">VIRTIO disk</div>
    <div style="position: absolute; top: 570px; right: 0; width: 180px; height: 26px; background-color: #2b2b36; border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #ccc;">UART0</div>
    <div style="position: absolute; top: 600px; right: 0; width: 180px; height: 26px; background-color: #2b2b36; border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #ccc;">PLIC</div>
    <div style="position: absolute; top: 635px; right: 0; width: 180px; height: 26px; background-color: #2b2b36; border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #ccc;">CLINT</div>
    <div style="position: absolute; top: 665px; right: 0; width: 180px; height: 46px; background-color: #2b2b36; border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #888;">Unused</div>
    <div style="position: absolute; top: 715px; right: 0; width: 180px; height: 26px; background-color: #2b2b36; border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #ccc;">boot ROM</div>
    <div style="position: absolute; top: 745px; right: 0; width: 180px; height: 26px; background-color: #2b2b36; border: 1px solid #444; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #888;">Unused</div>
    <!-- 中间映射连线 (SVG) -->
    <svg style="position: absolute; top: 0; left: 190px; width: 150px; height: 780px; pointer-events: none;">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#888" />
        </marker>
      </defs>
      <!-- Trampoline -> RAM Top -->
      <line x1="0" y1="38" x2="130" y2="280" stroke="#888" stroke-width="1.5" stroke-dasharray="3,3" marker-end="url(#arrow)" />
      <!-- Kstack 0 -> RAM -->
      <line x1="0" y1="102" x2="130" y2="320" stroke="#888" stroke-width="1.5" stroke-dasharray="3,3" marker-end="url(#arrow)" />
      <!-- Kstack 1 -> RAM -->
      <line x1="0" y1="166" x2="130" y2="350" stroke="#888" stroke-width="1.5" stroke-dasharray="3,3" marker-end="url(#arrow)" />
      <!-- Free memory Top (PHYSTOP) -> RAM Top -->
      <line x1="0" y1="260" x2="130" y2="260" stroke="#888" stroke-width="1.5" stroke-dasharray="3,3" marker-end="url(#arrow)" />
      <!-- Free memory Bottom -> RAM Mid -->
      <line x1="0" y1="360" x2="130" y2="360" stroke="#888" stroke-width="1.5" stroke-dasharray="3,3" marker-end="url(#arrow)" />
      <!-- Kernel data -> RAM Bottom -->
      <line x1="0" y1="384" x2="130" y2="384" stroke="#888" stroke-width="1.5" stroke-dasharray="3,3" marker-end="url(#arrow)" />
      <!-- Kernel text -> RAM Bottom edge -->
      <line x1="0" y1="428" x2="130" y2="428" stroke="#888" stroke-width="1.5" stroke-dasharray="3,3" marker-end="url(#arrow)" />
      <!-- VIRTIO -> VIRTIO -->
      <line x1="0" y1="553" x2="130" y2="553" stroke="#888" stroke-width="1.5" stroke-dasharray="3,3" marker-end="url(#arrow)" />
      <!-- UART0 -> UART0 -->
      <line x1="0" y1="583" x2="130" y2="583" stroke="#888" stroke-width="1.5" stroke-dasharray="3,3" marker-end="url(#arrow)" />
      <!-- PLIC -> PLIC -->
      <line x1="0" y1="613" x2="130" y2="613" stroke="#888" stroke-width="1.5" stroke-dasharray="3,3" marker-end="url(#arrow)" />
    </svg>
  </div>
  <div style="margin-top: 10px; font-size: 12px; color: #888; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; text-align: center;">
    * 左右地址空间通过页表映射对应
  </div>
</div>
  </div>
</div>

内核地址空间多采用直接映射，内核空间从 `KERNBASE` 开始

值得一提的是，每个进程都有一个内核栈，但内核栈并不保存在进程的用户地址空间中，而是保存在内核地址空间中，内核地址空间为所有进程共享，但只有当 CPU 处于 Supervisor Mode 时才可以访问。内核栈之间也会插入**guard page**，以防止栈溢出

## 物理页的分配

在 `walk` 函数中，若 `alloc` ≠ 0 时，会通过 `kalloc()` 函数新分配物理页，`kalloc` 实现在 `kernel/kalloc.c` 中

```C
// Allocate one 4096-byte page of physical memory.
// Returns a pointer that the kernel can use.
// Returns 0 if the memory cannot be allocated.
void *
kalloc(void)
{
  struct run *r;

  acquire(&kmem.lock);
  r = kmem.freelist;
  if (r)
    kmem.freelist = r->next;
  release(&kmem.lock);

  if (r)
    memset((char *)r, 5, PGSIZE); // fill with junk
  return (void *)r;
}
```

显然，`kalloc` 维护着一个链表，`freelist` 始终指向一个空闲页，当拿到空闲页时，会用 0x5 填充空闲页垃圾数据

<div style="padding:12px 16px;margin:10px 0;border:1px solid rgba(148,163,184,.3);border-left:4px solid #1d6fd0;border-radius:10px;background:rgba(29,111,208,.05);"><div style="font-family:ui-monospace,Menlo,monospace;font-size:13px;font-weight:700;color:#1d6fd0;margin-bottom:6px;">kalloc 功用</div><div style="font-size:14px;line-height:1.7;">
功能上，<code>kalloc</code>返回一个物理地址，但从实现上看，它返回的是一个指针，似乎更像是虚拟地址。实际上，<code>kalloc</code>只能由在内核态运行，由于内核采用直接映射，故虚拟地址等同于物理地址。当用户地址空间需要物理页时，由内核地址空间调用<code>kalloc</code>申请，然后通过<code>mappages</code>将物理页与虚拟地址产生联系

</div></div>

## 从虚拟地址到物理地址

我们以虚拟地址 <u>**0x0000_0000_0000_1004**</u> 为例串联起从虚拟地址到物理地址全过程

<div style="display:flex;gap:12px;padding:12px 16px;margin:10px 0;border:1px solid rgba(148,163,184,.3);border-radius:10px;"><div style="flex:0 0 26px;height:26px;border-radius:50%;background:rgba(29,111,208,.15);color:#1d6fd0;font-family:ui-monospace,Menlo,monospace;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center;">1</div><div style="flex:1;"><div style="font-size:14px;font-weight:600;margin-bottom:2px;">拆分地址</div><div style="font-size:13.5px;line-height:1.7;opacity:.8;">
将虚拟地址后39位拆分，得到
<div style="padding:4px 16px;margin:10px 0;border:1px solid rgba(148,163,184,.3);border-radius:10px;">

<div style="display:flex;gap:12px;padding:8px 0;border-bottom:1px solid rgba(148,163,184,.15);"><div style="flex:0 0 120px;font-family:ui-monospace,Menlo,monospace;font-size:13px;font-weight:600;color:#1d6fd0;">VPN[0]</div><div style="flex:1;font-size:13.5px;line-height:1.7;">1</div></div>

<div style="display:flex;gap:12px;padding:8px 0;"><div style="flex:0 0 120px;font-family:ui-monospace,Menlo,monospace;font-size:13px;font-weight:600;color:#1d6fd0;">VPN[1]</div><div style="flex:1;font-size:13.5px;line-height:1.7;">0</div></div>

<div style="display:flex;gap:12px;padding:8px 0;"><div style="flex:0 0 120px;font-family:ui-monospace,Menlo,monospace;font-size:13px;font-weight:600;color:#1d6fd0;">VPN[2]</div><div style="flex:1;font-size:13.5px;line-height:1.7;">0</div></div>

<div style="display:flex;gap:12px;padding:8px 0;"><div style="flex:0 0 120px;font-family:ui-monospace,Menlo,monospace;font-size:13px;font-weight:600;color:#1d6fd0;">Offset</div><div style="flex:1;font-size:13.5px;line-height:1.7;">4</div></div>

</div>

</div></div></div>

<div style="display:flex;gap:12px;padding:12px 16px;margin:10px 0;border:1px solid rgba(148,163,184,.3);border-radius:10px;">
<div style="flex:0 0 26px;height:26px;border-radius:50%;background:rgba(29,111,208,.15);color:#1d6fd0;font-family:ui-monospace,Menlo,monospace;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center;">2</div><div style="flex:1;"><div style="font-size:14px;font-weight:600;margin-bottom:2px;">用户态访问</div><div style="font-size:13.5px;line-height:1.7;opacity:.8;">通过<code>*</code>访问虚拟地址，此时CPU处于用户态
<div>1. 先从 <code>satp</code> 拿到根页表基址，找到第 <b>VPN[2] = 0 </b> 个PTE，发现它是有效的，从这个PTE中提取出出中间级页表的物理地址</div>

<div>2. 再在前面的物理地址基址中，找到第 <b>VPN[1] = 0 </b> 个PTE，发现它是有效的，从这个PTE中提取出叶子级页表的物理地址</div>

<div>3. 再在前面的物理地址基址，找到第 <b>VPN[0] = 1 </b> 个PTE，发现它是有效的，从这个PTE中提取物理页号，再拼上12位的<b>offset</b> , 得到物理地址</div>

<div>4. 最后去相应物理地址出读出数据</div>

</div></div></div>

<div style="display:flex;gap:12px;padding:12px 16px;margin:10px 0;border:1px solid rgba(148,163,184,.3);border-radius:10px;"><div style="flex:0 0 26px;height:26px;border-radius:50%;background:rgba(29,111,208,.15);color:#1d6fd0;font-family:ui-monospace,Menlo,monospace;font-size:13px;font-weight:700;display:flex;align-items:center;justify-content:center;">3</div><div style="flex:1;"><div style="font-size:14px;font-weight:600;margin-bottom:2px;">分配新内存</div><div style="font-size:13.5px;line-height:1.7;opacity:.8;">假设用户程序调用了<code>malloc</code>函数申请堆内存
<div>
<code>malloc</code> 会触发 <code>sbrk</code>系统调用，然后进入内核态，内核调用<code>kalloc</code>函数申请物理页，再调用<code>mappages</code>将物理内存与用户的虚拟地址产生映射关系，最后返回物理页对应的虚拟地址
</div>

</div></div></div>

## 用户虚拟地址，内核虚拟地址与物理地址

三者极易弄混，在习惯上，能直接访问的地址用指针表示，不能直接访问的地址用 uint64 表示

我们不能在内核态访问用户虚拟地址，因为在访问虚拟地址时，实际上是**MMU**根据 `satp` 寄存器中存放的物理地址读取，每个进程都有自己的页表。而内核的页表是一个定义在 `kernel/vm.c` 中的全局变量，在学习 syscall 时，我们已经知道，在汇编函数 `uservec`，会将 `satp` 从用户页表切换至内核页表，所以在系统调用时访问用户虚拟空间也是行不通的

因此，在编写系统调用实现函数，比如 `int open(char* file,int flags)`，我们需要接收一个字符串指针，但显然，在 `sys_open` 中，万万不能对拿到的指针进行解引用的，为了便于使用，xv6 实现了 `copyin` 和 `copyout` 来实现 kernel 和 user 数据复制，我们来看看 xv6 是怎么做的

```C
// Copy from user to kernel.
// Copy len bytes to dst from virtual address srcva in a given page table.
// Return 0 on success, -1 on error.
int
copyin(pagetable_t pagetable, uint64 psz, char *dst, uint64 srcva, uint64 len)
{
    uint64 n, va0, pa0;

    while (len > 0) {
        va0 = PGROUNDDOWN(srcva);
        pa0 = walkaddr(pagetable, va0);
        if (pa0 == 0) {
            if ((pa0 = vmfault(pagetable, psz, va0, 1)) == 0) {
                return -1;
            }
        }
        n = PGSIZE - (srcva - va0);
        if (n > len)
            n = len;
        memmove(dst, (void *)(pa0 + (srcva - va0)), n);

        len -= n;
        dst += n;
        srcva = va0 + PGSIZE;
    }
    return 0;
}

// Copy from kernel to user.
// Copy len bytes from src to virtual address dstva in a given page table.
// Return 0 on success, -1 on error.
int
copyout(pagetable_t pagetable, uint64 psz, uint64 dstva, char *src, uint64 len)
{
    uint64 n, va0, pa0;
    pte_t *pte;

    while (len > 0) {
        va0 = PGROUNDDOWN(dstva);
        if (va0 >= MAXVA)
            return -1;

        pa0 = walkaddr(pagetable, va0);
        if (pa0 == 0) {
            if ((pa0 = vmfault(pagetable, psz, va0, 0)) == 0) {
                return -1;
            }
        }

        if ((pte = walk(pagetable, va0, 0)) == 0) {
            // printk("copyout: pte should exist %lx %ld\n", dstva, len);
            return -1;
        }

        // forbid copyout over read-only user text pages.
        if ((*pte & PTE_W) == 0)
            return -1;

        n = PGSIZE - (dstva - va0);
        if (n > len)
            n = len;
        memmove((void *)(pa0 + (dstva - va0)), src, n);

        len -= n;
        src += n;
        dstva = va0 + PGSIZE;
    }
    return 0;
}
```

其实核心就是通过 `walkaddr` 函数手动地把 CPU 访问虚拟内存得到物理内存的工作做一遍，这里的**in**和**out**都是相较于内核而言

<div style="padding:12px 16px;margin:10px 0;border:1px solid rgba(148,163,184,.3);border-left:4px solid #1d6fd0;border-radius:10px;background:rgba(29,111,208,.05);"><div style="font-family:ui-monospace,Menlo,monospace;font-size:13px;font-weight:700;color:#1d6fd0;margin-bottom:6px;">ℹ 提示</div><div style="font-size:14px;line-height:1.7;">
<code>walk</code>和<code>walkaddr</code>大差不差，区别在于<code>walk</code>返回的是指向叶子PTE的内核虚拟地址，<code>walkaddr</code>返回的是传入虚拟地址通过页表找到的物理地址(但不带偏移量)

</div></div>

## 最后

虚拟内存机制是操作系统的重要机制，虚拟内存给进程提供连续、独立的虚拟地址空间，同时，物理页的申请由内核管理，保障了系统的安全。由于每个进程间虚拟内存的独立，保障了物理内存访问的安全性，也有利于实现进程间隔离。

当然，虚拟内存并不只是软件的设计，更有 CPU 硬件的约束。在 CPU 中，
**MMU（Memory Management Unit）** 作为硬件模块，遵循特定的索引访问机制。更确切地说，内核负责建立和维护页表、管理物理页框和映射策略；MMU 按硬件规定的页表格式和遍历规则完成地址转换与权限检查；缺页时 MMU 触发异常，由内核处理。
