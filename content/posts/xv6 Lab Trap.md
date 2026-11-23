---
title: xv6 Lab Trap
subtitle: why trap?
date: 2026-11-23T19:41:13+08:00
slug: xv6-lab-trap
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

你掉进陷阱啦！

</p>

<p style="font-size: 13px; color: light-dark(#888, #9aa3b2); letter-spacing: .1em; text-align: right; margin: 40px 0 0;">— 2026/11/23</p>

</div>

## RISC-V

在学习 RISC-V，我会将其与 x86 进行对比学习

### 寄存器

RISC-V 有 32 个通用寄存器
分别是

|    zero    |    ra    |   sp   |   s0   |   t0~t6    |     a0 ~ a7      |  s1 ~ s11  |
| :--------: | :------: | :----: | :----: | :--------: | :--------------: | :--------: |
| 硬接线为 0 | 返回地址 | 栈指针 | 帧指针 | 临时寄存器 | 存放参数和返回值 | 保存寄存器 |

| 调用者保存寄存器 | 被调用者保存寄存器 |
| :--------------: | :----------------: |
|     ra,t0~t6     |    sp,s0,s1~s11    |

而 x86 中有 16 个通用寄存器

|    rax     |    rbx     |  rdx   |  rcx   |  rsp   |  rbp   |  rdi   |  rsi   |            r8~r15            |
| :--------: | :--------: | :----: | :----: | :----: | :----: | :----: | :----: | :--------------------------: |
| 存放返回值 | 常用作基址 | 参数 3 | 参数 4 | 栈指针 | 帧指针 | 参数 1 | 参数 2 | r8 和 r9 作为参数 5 和参数 6 |

|         调用者保存寄存器          | 被调用者保存寄存器 |
| :-------------------------------: | :----------------: |
| rax,rdx,rcx,rdi,rsi,r8,r9,r10,r11 |  rbx,rbp,r12~r15   |

### 函数调用

函数调用使用 `call` 伪指令，之所以是伪指令，是因为实际上 `call func` 会展开为

```asm
auipc ra, %pcrel_hi(func)
jalr  ra, %pcrel_lo(func)(ra)
```

实际上做的事情就是

1. 将当前指令下一条指令的地址写入 `ra`
2. 将目标地址写入 `pc`

这与 x86 的一个显著区别就是在 x86 中返回地址是要压栈的，而这里是把返回地址放入 `ra` 寄存器中

进入被调用函数之后，也就是函数序言

```asm
    addi sp, sp, -16      
    sd   ra, -8(sp)       
    sd   s0, -16(sp)      
    addi s0, sp, 16       
```

所做的事情也就是

1. 分配栈空间，也就是栈指针向下移动（记得 16 字节对齐）
2. 将返回地址压栈
3. 保存帧指针
4. 保存被调用寄存器在栈内

可以看出，帧指针是相对于返回地址是在低地址的，这一点与 x86 一致，不过 risc-v 中，返回地址压栈是手动的

在函数尾声中

```asm
    lw   ra, 28(sp)        
    lw   s0, 24(sp)        
    lw   s1, 20(sp)
    lw   s2, 16(sp)
    addi sp, sp, 32      
    ret       
```

1. 恢复返回地址
2. 恢复被调用保存寄存器
3. 释放帧指针
4. 释放栈帧

## Backtrace

<div style="padding: 40px 20px; border-radius: 12px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 800px; margin: 0 auto; color: #fff; box-sizing: border-box;">
  <h3 style="text-align: center; margin-top: 0; margin-bottom: 35px; font-weight: 600; font-size: 22px; color: #fff; letter-spacing: 1px;">xv6 栈帧布局 (Stack Frame)</h3>
  <div style="display: flex; max-width: 650px; margin: 0 auto; gap: 15px;">
    <!-- 左侧地址标签 -->
    <div style="display: flex; flex-direction: column; justify-content: space-between; text-align: right; color: #888; font-size: 13px; padding: 15px 0; width: 70px; line-height: 1.5;">
      <div>高地址<br>(High)</div>
      <div style="padding-top: 120px;">...</div>
      <div>低地址<br>(sp)</div>
    </div>
    <!-- 右侧栈帧结构 -->
    <div style="flex: 1; border: 1px solid #444; border-radius: 8px; overflow: hidden; display: flex; flex-direction: column;">
      <!-- Caller's Frame -->
      <div style="background-color: #2c2d35; padding: 18px 20px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #444;">
        <span style="color: #a0a0a0; font-weight: 500;">Caller's Frame</span>
        <span style="color: #777; font-size: 14px;">调用者栈帧</span>
      </div>
      <div style="background-color: #3a2228; padding: 18px 20px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #444;">
        <span style="color: #f28b82; font-weight: 500;">ra (Return Address)</span>
        <span style="color: #d69ca0; font-size: 14px;">返回地址</span>
      </div>
      <!-- 前一个帧指针 (fp) -->
      <div style="background-color: #302a42; padding: 18px 20px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #444;">
        <span style="color: #c58af9; font-weight: 500;">fp (Frame Pointer)</span>
        <span style="color: #a99cc9; font-size: 14px;">前一个帧指针</span>
      </div>
      <!-- 保存的寄存器 -->
      <div style="background-color: #33301f; padding: 18px 20px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #444;">
        <span style="color: #fdd663; font-weight: 500;">s0-s11 (Saved Regs)</span>
        <span style="color: #d4b95e; font-size: 14px;">保存的寄存器</span>
      </div>
      <!-- 局部变量 -->
      <div style="background-color: #233622; padding: 18px 20px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #444;">
        <span style="color: #81c995; font-weight: 500;">Local Variables</span>
        <span style="color: #6da07a; font-size: 14px;">局部变量</span>
      </div>
      <!-- Callee's Frame (未分配/向下增长) -->
      <div style="background: repeating-linear-gradient(45deg, #2c2d35, #2c2d35 10px, #3a3b45 10px, #3a3b45 20px); padding: 18px 20px; display: flex; justify-content: space-between; align-items: center;">
        <span style="color: #aaa; font-weight: 500;">Callee's Frame</span>
        <span style="color: #888; font-size: 14px;">被调用者栈帧 (向下增长)</span>
      </div>
    </div>
  </div>
  <!-- 底部注释 -->
  <div style="color: #666; font-size: 13px; margin-top: 35px; text-align: center; border-top: 1px solid #333; padding-top: 15px;">
    * 各段高度仅为示意，实际依赖架构（如 RISC-V）的对齐要求。
  </div>
</div>

在函数序言之后，`s0` 中存放就是函数栈帧底部的地址，往下 8 个字节就是返回地址，再往下 8 个字节就是上一个函数栈帧底部的地址，所以说，我们总可以通过当前函数帧指针找到上一个函数的帧指针，这就类似于链表。

那我们如何确定栈帧形成的链表已经结束了呢？

在内核分配内核栈时，应该遵循页对齐的，也就是说，如果在同一个内核栈的函数栈帧，它们帧指针应该是在同一页的

```C
#define PGROUNDDOWN(a) (((a)) & ~(PGSIZE - 1))
```

`riscv.h` 提供了这样一个 `PGROUNDDOWN` 宏，它的作用是截取地址的前 52 位，如果地址前 52 位相同，那么它们就在同一页

<div style="padding:12px 16px;margin:10px 0;border:1px solid rgba(148,163,184,.3);border-left:4px solid #1d6fd0;border-radius:10px;background:rgba(29,111,208,.05);"><div style="font-family:ui-monospace,Menlo,monospace;font-size:13px;font-weight:700;color:#1d6fd0;margin-bottom:6px;">ℹ Note</div><div style="font-size:14px;line-height:1.7;">
可能有人会有疑问，如果内核栈大小超过1页了，怎么办呢？其实在xv6中，内核栈的大小就刚好是一页，所以不会出现这个问题
<div>
在Linux上，backtrace的实现并不是靠帧指针，而是会有一张专门的表来存放调用链的元数据
</div>
</div></div>

在实际写 backtrace 的过程中，打印地址可能会对结果一脸茫然，这里可以大致了解一下不同区域的范围

在内核虚拟地址空间中，最大地址为 **0x4000000000** 最上方是 **Trampoline**，然后是多个 **kernel stack** 和 **guard page**，这些都不是直接映射的

其次是在**PHYSTOP**与**KERNBASE**之间的区域，这部分内存用于保存内核数据（也就是全局变量和静态变量）和代码段。这些内存都是直接映射的

<div style="padding:12px 16px;margin:10px 0;border:1px solid rgba(148,163,184,.3);border-left:4px solid #1d6fd0;border-radius:10px;background:rgba(29,111,208,.05);"><div style="font-family:ui-monospace,Menlo,monospace;font-size:13px;font-weight:700;color:#1d6fd0;margin-bottom:6px;">ℹ Note</div><div style="font-size:14px;line-height:1.7;">
<code>PHYSTOP</code>是指的是Physical Stop，表示这是物理内存的结束地址，KERNBASE = 0x80000000 , PHYSTOP = 0x88000000,这中间夹着128MB的内存大小
</div></div>

最后一部分是 0x0~0x80000000，这一步分都是驱动，也是采取直接映射的

## alarm

这题首先我们要弄懂我们要做什么

简单来说，需要完成两个系统调用 `sigalarm` 和 `sigreturn`

它们的用户层接口分别是

```C
int sigalarm(int interval, void (*handler)());
int sigreturn(void);
```

`sigalarm` 接收两个参数，作用是每过 `interval` 个 tick 后，就调用一次 `handler`

### 时钟机制

在 risc-v 中，有一个 `time` 寄存器，是一个由硬件管理不断自增的计时器，而 xv6 提供了 `r_time` 接口来获取其值

`time` 寄存器自增的单位是**cycle**，1s = 1000000 cycles,`time` 的自增是由硬件控制的，软件无法干预，也不用干预

而本实验中的 `ticks` 是一个全局变量，它有内核进行维护，其维护的主要函数是 `clockintr`

```C
void
clockintr()
{
    if (cpuid() == 0) {
        acquire(&tickslock);
        ticks++;
        wakeup(&ticks);
        release(&tickslock);
    }

    w_stimecmp(r_time() + 1000000);
}
```

由于可能有多核 CPU，只让 `cpu0` 对 `ticks` 的值进行更新，这段代码的重点在于

```C
w_stimecmp(r_time() + 1000000);
```

原理是 cpu 中还有个寄存器 `stimecmp`，`w_stimecmp` 表示将 `stimecmp` 修改为 `当前cycles + 1000000`

每次 `time` 寄存器自增时，都会于 `stimecmp` 寄存器内的值进行比较，如果相等，则会触发一次时钟中断，每次触发时钟中断都会调用 `clockintr` 函数，更新 `ticks` 和 `stimecmp`

可以看出，每次更新 `ticks` 的间隔为 `1000000cycles`，也就是说

$$

0.1 s = 1 tick = 1000000 cycles

$$

---

回到 `sigalarm`，每过 `interval` 个 ticks，我们就需要调用 `handler`。考虑到需要检测 `ticks`，所以需要把检测和调用 `handler` 的代码放在时钟中断的相关逻辑中。最重要也是最困难的是如何安全的调用 `handler`

考虑相关需求

1. 在调用 `handler` 前后，我们需要保证在用户态的上下文不改变，也就是说在发生 alarm，调用 `handler` 之后，原代码继续执行

2. 在 `handler` 结束之前，不能再次调用 `handler`，所以我们需要一个变量维护 `handler` 调用状态

3. 每次 `handler` 结束后，会调用 `sigreturn` 为返回到原位置做准备

看起来有点困难，实际上一点也不简单，先梳理一下常见的坑

1. 在获得 `handler` 的用户虚拟地址后，通过 `walkaddr` 得到物理地址进行调用

<div style="padding:12px 16px;margin:10px 0;border:1px solid rgba(148,163,184,.3);border-left:4px solid #1d6fd0;border-radius:10px;background:rgba(29,111,208,.05);"><div style="font-family:ui-monospace,Menlo,monospace;font-size:13px;font-weight:700;color:#1d6fd0;margin-bottom:6px;">解决方法</div><div style="font-size:14px;line-height:1.7;">
这是函数指针于变量指针一个很大的区别，变量我们获得其物理地址之后直接访问就可以了，但函数指令却不行，因为缺少函数执行的上下文。所以如果要执行<code>handler</code>，我们还是需要回到用户虚拟空间进行执行，方法也是很简单的，那就是改变当前<code>proc</code>的<code>trapframe</code>的<code>epc</code>字段为<code>handler</code>的用户虚拟地址
</div></div>

2. 忽略 `sigreturn` 的返回值

<div style="padding:12px 16px;margin:10px 0;border:1px solid rgba(148,163,184,.3);border-left:4px solid #1d6fd0;border-radius:10px;background:rgba(29,111,208,.05);"><div style="font-family:ui-monospace,Menlo,monospace;font-size:13px;font-weight:700;color:#1d6fd0;margin-bottom:6px;">解决方法</div><div style="font-size:14px;line-height:1.7;">
这里就涉及到了一个很重要的点:系统调用在内核层面的封装函数一定有是以<code>uint64</code>为返回值且不含参数的，在<code>syscall</code>分发函数中，会将封装函数的返回值赋值给<code>trapframe</code>的<code>a0</code>寄存器，作为用户层系统调用的返回值，假设在实际实现为<code>void</code>，那么最后在赋给a0的值就是垃圾值了，所以一定要返回原本存的a0
</div></div>

在实现的过程中我们需要在 `struct proc` 中增加一些字段，并且记得在 `allocproc` 中初始化。在对每个进程都需要做一些处理时，逻辑应写在 `allocproc` 函数，而不是 `kfork` 函数，因为第一个进程不是通过 `kfork` 创建，但需要经过 `allocproc` 函数
