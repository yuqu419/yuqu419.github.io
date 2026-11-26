---
title: 算法学习 贪心算法
subtitle: Greedy like you
date: 2026-11-26T21:14:13+08:00
slug: algorithm-greedy
draft: false
description:
keywords:
weight: 0
categories:
  - 学习
collections:
  - 算法
tags:
  - greedy
  - algorithm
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

贪心是一种智慧

</p>


<p style="font-size: 13px; color: light-dark(#888, #9aa3b2); letter-spacing: .1em; text-align: right; margin: 40px 0 0;">— 2026/11/26</p>

</div>

## 贪心算法

贪心算法的总体思想是每步局部最优，得到整体最优。

> 注意：局部最优未必整体最优，需要严格的数学证明，推荐阅读[贪心](https://www.luogu.me/article/47d78t3x#%E8%B4%AA%E5%BF%83%E7%AE%80%E4%BB%8B)


## 相邻交换

相邻交换（**Exchange Argument**）是一种贪心策略，一般在排队问题中使用

当考虑一个队伍如何排列时，可以先考虑局部，考虑相邻的两个元素交换后是否影响最终结果，当相邻两个元素取到最优时，整体就取到最优解。

例：

有$ n $个人排队接水，第$ i $ 个人接水需要 $ T_i $ 分钟。怎么排队，能让所有人的平均等待时间最短？

我们假设 A，B 两人相邻，A 接水时长为 $T_A$，B 排队接水为 $T_B$，在前面的人的排队时长为 $T_S$。那么，当 A 在 B 之前时，A、B 排队时长之和为 $$T_1 = T_S + T_S + T_A = 2 T_S + T_A$$ 同理，当 B 在 A 之前时，排队时长之和为 $$T_1 = T_S + T_S + T_B = 2 T_S + T_B$$ 假设 A 拍在 B 之前为最优解，那么 $$ T_1 < T_2 $$ 则 $$T_A < T_B$$ 所以，应该让接水时间短的人排在前面，这样就找到了最优解。

> 练习：[P1080 国王游戏](https://www.luogu.com.cn/problem/P1080)

## 区间调度

给定若干区间（任务），每个区间有开始时间与结束时间，目标是选择**最多数量的互不重叠区间**

论证思路：

1. 选择最早结束的区间能最大限度为后续区间留除空间
2. 若最优解未选择该区间，也可将其替换为结束更早的区间而不减少可选数量

这里运用了交换论证的思想

<div style="padding:12px 16px;margin:10px 0;border:1px solid rgba(148,163,184,.3);border-left:4px solid #1d6fd0;border-radius:10px;background:rgba(29,111,208,.05);"><div style="font-family:ui-monospace,Menlo,monospace;font-size:13px;font-weight:700;color:#1d6fd0;margin-bottom:6px;">ℹ 交换论证</div><div style="font-size:14px;line-height:1.7;">

所谓交换论证，就是将贪心解与最优解的某一个步骤进行交换，证明交换后的最优解仍然成立。那么贪心解也是最优解

<div>

比如有一个排队问题，我们得到贪心解 $G(g_1,g_2,...,g_n)$，最优解为$ O（o_1,o_2,..,o_n）$

</div>

将最优解的第一步替换，得到$ O'（g_1,o_2,..,o_n）$,证明替换后的$O'$不弱于$O$。如果证明每一步替换都不弱于$O$，则贪心解为最优解

</div></div>

如果区间带有权重，贪心策略会失效，需使用动态规划

## Johnson法则

**Johnson法则**用于解决两台机器流水作业问题

适用限制：适用于两台机器，且每个作业都必须先M1，后M2

结论：单个作业如果M1时间短于M2，M1上时间短的往前排，如果M1时间长于M2，M2上时间长的往前排




# 例题

## P1842 [奶牛玩杂技](https://www.luogu.com.cn/problem/P1842)

<div style="max-width:760px;margin:16px auto;padding:16px 20px;border-left:3px solid #4a6fa5;background: transparent;border-radius:0 8px 8px 0;font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;line-height:1.75;color: #c5d3e1;">

每头牛都有自己的体重以及力量，编号为 $i $的奶牛的体重为 $W_i$，力量为 $S_i$

当某头牛身上站着另一些牛时它就会在一定程度上被压扁，我们不妨把它被压扁的程度叫做它的压扁指数。对于任意的牛，她的压扁指数等于摞在她上面的所有奶牛的总重（当然不包括她自己）减去她的力量。奶牛们按照一定的顺序摞在一起后，她们的总压扁指数就是被压得最扁的那头奶牛的压扁指数。

你的任务就是帮助奶牛们找出一个摞在一起的顺序，使得总压扁指数最小。

</div>

假设有两只候选牛 A,B 最有可能被压得最扁，假设 A,B 两头牛把牛分成了三部分，最上面重量为 $W_u$，中间为 $W_m$，最下面为 $W_d$

当 A 在 B 上方时，总压扁指数为

$$
P_1 = max(W_u- S_A,W_u + W_m + W_A- S_B)
$$

当 B 在 A 上方时，总压扁指数为

$$
P_2 = max(W_u- S_B,W_u + W_m + W_B- S_A)
$$

假设 A 在上方时的总压扁指数最小，则

$$
max(W_u- S_A,W_u + W_m + W_A- S_B) < max(W_u- S_B,W_u + W_m + W_B- S_A) 
$$

然后分类讨论，可以得到

$$
W_A+S_A < W_B+S_B
$$

但是分类讨论太麻烦了，我们可以假设 A，B 相邻，问题简化为

$$
max(W_s- S_A,W_s + W_A- S_B) < max(W_s- S_B,W_s + W_B- S_A) 
$$

然后再分类讨论，也能得到正确结果

## 二进制串构造


<div style="max-width:760px;margin:16px auto;padding:16px 20px;border-left:3px solid #4a6fa5;background: transparent;border-radius:0 8px 8px 0;font-family:-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;line-height:1.75;color: #c5d3e1;">

给定一个长度为 n的01串$S=S_1S_2...S_n$。你需要在每两个相邻的数字$Si$ 与$Si+1$ 之间（共$n−1$个位置）各插入一个位运算符，使生成的表达式最终运算结果为0。
可供选择的运算符有三种，其运算规则如下：
• 按位与（&）：对于表达式a&b，此表达式的值为 1当且仅当a=b=1，否则为 0。
• 按位异或（^）：对于表达式a^b，此表达式的值为 1当且仅当a=1,b=0或a=0,b=1，否
则为 0。
• 按位或（|）：对于表达式a|b，此表达式的值为 0当且仅当a=b=0，否则为 1。
注意，本题中位运算的优先级与C语言一致，规则如下：
1. 按位与（&）的优先级最高。
2. 按位异或（^）的优先级低于按位与，但高于按位或。
3. 按位或（|）的优先级最低。
4. 对于优先级相同的运算，按照自左向右的顺序结合计算。
你需要构造出一组合法的运算符序列，使得整个表达式最终的运算结果等于0。如果存在多种方案，输
出任意一种即可。可以证明对于所有合法的输入总能找到至少一组合法的构造方案。
</div>

通过回溯来解题，我们需要的最终结果为0
如何得到0呢
$$
\begin{align}
0 {\ \ \ }\&{\ \ \ } 0 = 0 \\\\
1 {\ \ }\oplus{\ \ } 1 = 0  \\\\
1 {\ \ \ }\&{\ \ \ } 0 = 0 \\\\
\end{align}
$$

我们发现,0，1总有办法得到0，所以
贪心策略为，假定前面的总能得到0
比如：000，设前两个零得到的是0，很容易得到
$$
0 = 0 \& 0 \& 0
$$

