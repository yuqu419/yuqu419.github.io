---
title: xv6 Lab Copy-on-Write
subtitle: I COW?
date: 2026-12-04T20:21:13+08:00
slug: xv6-lab-cow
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

啥是写时复制？

</p>

<p style="font-size: 13px; color: light-dark(#888, #9aa3b2); letter-spacing: .1em; text-align: right; margin: 40px 0 0;">— 2026/12/04</p>

</div>

## 虚拟内存管理

我们知道内存都是按页分配的，当需要申请物理页时，调用 `kallloc` 函数，释放物理页时，调用 `kfree` 函数
而管理页表和联系物理页和虚拟页是由 `vm.c` 中的个函数完成的
让我们来详细学习一下 `vm.c` 中的各函数

### 内核虚拟地址空间管理函数

#### <u>kvmmake</u>

`kvminit` 是名义初始化函数，但是实际上就一行 `kernel_pagetable = kvmmake();`，`kvmmake` 是 `kernel_pagetable` 的实际初始化函数

主要工作

- 分配根页表
- 清零页表
- 映射外部设备
- 映射内核代码段
- 映射内核代码段和可用物理内存
- 映射 `trampoline`
- 为进程分配内核栈

#### <u>kvminithart</u>

`kvminithart` 让 CPU 真正开始使用内核页表

```c
sfence_vma(); // 刷新TLB
w_satp(MAKE_SATP(kernel_pagetable)); // 设置satp寄存器
sfence_vma();
```

#### <u>kvmmap</u>

```c
void
kvmmap(pagetable_t kpgtbl, uint64 va, uint64 pa, uint64 sz, int perm)
{
    if (mappages(kpgtbl, va, sz, pa, perm) != 0)
        panic("kvmmap");
}
```

映射物理地址与内核虚拟地址，实际上也就一行，也就是调用 `mappages`

### 用户虚拟地址空间管理函数

#### <u>uvmcreate</u>

创建虚拟页表，十分简单

```c
pagetable_t
uvmcreate()
{
    pagetable_t pagetable;
    pagetable = (pagetable_t)kalloc();
    if (pagetable == 0)
        return 0;
    memset(pagetable, 0, PGSIZE);
    return pagetable;
}
```

#### <u>uvmalloc</u>

扩大虚拟地址空间

```c
uint64
uvmalloc(pagetable_t pagetable,
         uint64 oldsz,
         uint64 newsz,
         int xperm)
```

其中，`oldsz` 表示当前进程虚拟内存大小，其实是创建虚拟页的起始地址

#### <u>uvmdealloc</u>

缩小虚拟地址空间

```c
uint64
uvmdealloc(pagetable_t pagetable,
           uint64 oldsz,
           uint64 newsz)
```

#### <u>uvmummap</u>

取消指定范围内虚拟地址与物理地址的映射

```c
void
uvmunmap(pagetable_t pagetable,
         uint64 va,
         uint64 npages,
         int do_free)
```

其中，`do_free` 决定是否释放对应的物理页

#### <u>freewalk</u>

释放页表，会递归释放各级页表

```c
void
freewalk(pagetable_t pagetable)
```

freewalk 要求所有的叶子 PTE 映射已被移除，否则 `panic`

#### <u>uvmfree</u>

释放用户地址空间，其实一看代码便知，先使用 `uvmunmap` 取消映射，再通过 `freewalk` 释放页表

```c
void
uvmfree(pagetable_t pagetable, uint64 sz)
{
    if (sz > 0)
        uvmunmap(pagetable, 0, PGROUNDUP(sz) / PGSIZE, 1);
    freewalk(pagetable);
}
```

#### <u>uvmcopy</u>

```c
int
uvmcopy(pagetable_t old,
        pagetable_t new,
        uint64 sz)
```

将一个进程的虚拟内存复制给另一个进程，其实仅再 `kfork` 中调用，也就是将父进程的用户内存复制给子进程

## Page Fault

在 RISC-V 中，页错误主要分为三种

|            类型            | scause |              含义              |
| :------------------------: | :----: | :----------------------------: |
| **Instruction Page Fault** |   12   | 指令访问发生地址转换或权限错误 |
|   - **Load Page Fault**    |   13   |   读取发生地址转换或权限错误   |
|   - **Store Page Fault**   |   15   |   写入发生地址转换或权限错误   |

当发生 Page Fault 时，又会进入 Trap，陷入内核态，然后又是 CPU 硬件处理，到 `uservec`，再到 `usertrap`，与 syscall 不同的地方就是在于 `usertrap`

`usertrap` 在通过 `scause` 寄存器内的值对 trap 进行分发时，有一条分支

```C
else if ((r_scause() == 15 || 
        r_scause() == 13) &&
        vmfault(
        p->pagetable, 
        p->sz, 
        r_stval(),
        (r_scause() == 13) ? 1 : 0) != 0) {
    // page fault on lazily-allocated page
  }
```

首先先看 `r_scause` 是否等于 13 或 15，这是因为，当发生 Load Page Fault 和 Store Page Fault 时，`scause` 寄存器内的值分别为 13 和 15。这两种情况才会是缺页出现。

然后调用 `vmfault`，这个函数的主要作用就是对缺页的情况进行处理。为什么需要对缺页情况处理呢？

这是 xv6 **Lazy Allocation**的重要的实现

**Lazy Allocation**是一种分配机制，当用户使用 `sbrklazy` 请求扩大堆空间时，并不会立即分配物理页面，而是只扩大进程记录的虚拟内存的大小

因此当实际访问内存时，会触发缺页，然后 `trap` 陷入内核态，调用 `vmfault` 申请内存

### <u>vmfault</u>

```c
uint64
vmfault(pagetable_t pagetable, uint64 psz, uint64 va, int read)
{
  uint64 mem;

  if (va >= psz)
    return 0;
  va = PGROUNDDOWN(va);
  if (ismapped(pagetable, va)) {
    return 0;
  }
  mem = (uint64)kalloc();
  if (mem == 0)
    return 0;
  memset((void *)mem, 0, PGSIZE);
  if (mappages(pagetable, va, PGSIZE, mem, PTE_W | PTE_U | PTE_R) != 0) {
    kfree((void *)mem);
    return 0;
  }
  return mem;
}

int
ismapped(pagetable_t pagetable, uint64 va)
{
  pte_t *pte = walk(pagetable, va, 0);
  if (pte == 0) {
    return 0;
  }
  if (*pte & PTE_V) {
    return 1;
  }
  return 0;
}
```

当 `vmfault` 返回物理地址时（非零），就说明确实是发生了缺页，且 `vmfault` 成功为缺失的虚拟页映射了物理页。如果返回为零，就代表不是这种情况，于是跳转到其他分支

## Copy-on-Write

写时复制（Copy-on-Write COW）是一项十分重要的技术，而 xv6 官方并没有实现，而是将其作为一个 lab

### 实现 COW 的思路

COW 主要是用在调用 `fork` 时将完全复制父进程的内存空间到子进程改为父进程和子进程共享一份副本，当需要进行修改时，再对其进行复制。为了区别当前页是否为共享，可以定义

```c
#define PTE_C 1 << 8 //COW
```

将 COW 状态记录在叶子 PTE 中，标记这一页是由于 COW 而被共享的，并且需要将 `PTE_W` 位移除

```c
*pte &= ~PTE_W
```

<div style="padding:12px 16px;margin:10px 0;border:1px solid rgba(148,163,184,.3);border-left:4px solid #1d6fd0;border-radius:10px;background:rgba(29,111,208,.05);"><div style="font-family:ui-monospace,Menlo,monospace;font-size:13px;font-weight:700;color:#1d6fd0;margin-bottom:6px;">PTE_C的位置</div><div style="font-size:14px;line-height:1.7;">
让我们来回忆一下PTE的组成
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
</div>

在第 8、9 位是被保留的，因此可以将第八位作为 `PTE_C` 标记，为了区分该页是不是原本就可是可写的，我们只会对原本有 `PTE_W` 的叶子 PTE 添加 `PTE_C`

> 其实我觉得一个更好的解决方案是将第九位同样作为标记位，记录该叶子 PTE 是否原本就是可写的，这里是为了简便采取的方法
</div>

所以首先需要修改的逻辑将复制改为共享，完成复制逻辑的函数是 `uvmcopy`

```c
int
uvmcopy(pagetable_t old, pagetable_t new, uint64 sz)
{
  pte_t *pte;
  uint64 pa, i;
  uint flags;
  char *mem;

  for (i = 0; i < sz; i += PGSIZE) {
    if ((pte = walk(old, i, 0)) == 0)
      continue; // page table entry hasn't been allocated
    if ((*pte & PTE_V) == 0)
      continue; // physical page hasn't been allocated
    pa = PTE2PA(*pte);
    flags = PTE_FLAGS(*pte);
    if ((mem = kalloc()) == 0)
      goto err;
    memmove(mem, (char *)pa, PGSIZE);
    if (mappages(new, i, PGSIZE, (uint64)mem, flags) != 0) {
      kfree(mem);
      goto err;
    }
  }
  return 0;

err:
  uvmunmap(new, 0, i / PGSIZE, 1);
  return -1;
}
```

可以发现，`uvmcopy` 是直接将父进程的内存复制到子进程，我们要实现的将不直接分配内存页，而是将页打上 `PTE_C` 标记，移除 `PTE_W`

<div style="padding:12px 16px;margin:10px 0;border:1px solid rgba(148,163,184,.3);border-left:4px solid #1d6fd0;border-radius:10px;background:rgba(29,111,208,.05);"><div style="font-family:ui-monospace,Menlo,monospace;font-size:13px;font-weight:700;color:#1d6fd0;margin-bottom:6px;">ℹ 为啥移除PTE_W</div><div style="font-size:14px;line-height:1.7;">
<div>
其一是共享页确实不能被写入了，当然要移除<code>PTE_W</code>

</div>

<div>
其二是Lazy Allocation，当往共享页中写入时，会触发页错误，从而陷入内核态对这个错误进行处理，后续会在<code>vmfault</code>中对其实现·
</div>
</div></div>

除此之外，我们还需要引用计数，因为我们不知道物理页被哪些进程所使用，这样无法释放物理页，所以需要引用计数

在本实验中，我们实现引用计数的方法是定义一个数组 `refcnts`，记录所有的物理页的引用计数。在 Linux 中，使用 `struct page` 来作为物理页的描述符

那么这个数组的大小是多少呢？

物理内存的 `PHYSTOP`~`KERNBASE` 的这段空间是 Physical Memory，在低地址处有其驱动，理论上，数组大小为

$$
N = \frac{PHYSTOP - KERNBASE}{PGSIZE}
$$

但如果这样写，修改 `refcnts` 时需要根据页算偏移，简便起见

$$
N = \frac{PHYSTOP}{PGSIZE}
$$

我们可以声明这个声明在 `kernel/kalloc.c`（其他位置也可以），为了让 `uvmcopy` 可以增加引用计数，再定义一个 `refcntinc` 函数，为了防止竞争，需要使用锁

```c
// in kalloc.c
int refcnts[PHYSTOP / PGSIZE];

void refcntinc(uint64 pa){
    acquire(&kmem.lock);
    refcnts[PA2INDEX(pa)] += 1;
    release(&kmem.lock);
}
```

> 这里 `PA2INDEX` 是定义在 `riscv.h` 的将物理地址地址转换为 `refcnts` 索引的宏，也就是 `(PGROUNDDOWN(pa) / (PGSIZE))`，等效于 `pa >> 12`

下面来改 `uvmcopy`

```c
int
uvmcopy(pagetable_t old, pagetable_t new, uint64 sz)
{
    pte_t *pte;
    uint64 pa, i;
    uint flags;

    for (i = 0; i < sz; i += PGSIZE) {
        if ((pte = walk(old, i, 0)) == 0)
        continue; // page table entry hasn't been allocated
        if ((*pte & PTE_V) == 0)
        continue; // physical page hasn't been allocated
        pa = PTE2PA(*pte);
        *pte |= PTE_C; //记录PTE_C
        *pte &= ~PTE_W; //移除PTE_W
        flags = PTE_FLAGS(*pte);
        refcntinc(pa); //增加引用计数
        if(mappages(new, i, PGSIZE, pa, flags) != 0){ //将子进程页表映射到共享页
            goto err;
        }
    }
    return 0;

    err:
    uvmunmap(new, 0, i / PGSIZE, 1);
    return -1;
}
```

这样 COW 在 `fork` 时的逻辑就完成了，然后就是在物理页申请和释放时的处理

- 申请物理页

在申请物理页时，把申请的物理页的引用计数改为 1，为了防止竞争，仍然需要加锁

原本的 `kalloc` 函数

```c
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

改后的 `kalloc` 函数

```c
void *
kalloc(void)
{
    struct run *r;

    acquire(&kmem.lock);
    r = kmem.freelist;
    if (r){
        kmem.freelist = r->next;
        refcnts[PA2INDEX((uint64)r)] = 1;
    }
    release(&kmem.lock);
    if (r)
        memset((char *)r, 5, PGSIZE); // fill with junk
    return (void *)r;
}
```

- 释放物理页

在释放物理页时，先检查减少引用计数，再检查其引用计数是否为 0，如果为 0，才释放物理页，为了防止竞争，仍旧需要加锁

原本的 `kfree` 函数

```c
void
kfree(void *pa)
{
  struct run *r;

  if (((uint64)pa % PGSIZE) != 0 || (char *)pa < end || (uint64)pa >= PHYSTOP)
    panic("kfree");

  // Fill with junk to catch dangling refs.
  memset(pa, 1, PGSIZE);

  r = (struct run *)pa;

  acquire(&kmem.lock);
  r->next = kmem.freelist;
  kmem.freelist = r;
  release(&kmem.lock);
}
```

修改后的 `kfree` 函数、

```c
void
kfree(void *pa)
{
    struct run *r;

    if (((uint64)pa % PGSIZE) != 0 || (char *)pa < end || (uint64)pa >= PHYSTOP)
        panic("kfree");
    acquire(&kmem.lock);
    if(refcnts[PA2INDEX((uint64) pa)] > 0){
        refcntinc[PA2INDEX((uint64) pa)] -= 1;
    }
    if(refcnts[PA2INDEX((uint64) pa)] > 0){
        return;
    }
    release(&kmem.lock);
    
    // Fill with junk to catch dangling refs.
    memset(pa, 1, PGSIZE);
    r = (struct run *)pa;
    acquire(&kmem.lock);
    r->next = kmem.freelist;
    kmem.freelist = r;
    release(&kmem.lock);
}
```

然后接下来的就是重点了，那就是当进程想要修改共享页时的行为逻辑。

当在用户态修改共享页时，CPU 查询页子 PTE 的 `PTE_W`，发现不可写，直接触发页错误，陷入内核态，进入 `vmfault` 函数进行处理
`vmfault` 函数原本的逻辑为了实现 Lazy Allocation，`vmfault` 会根据 `psz` 申请物理页并进行映射

现在我们要让它实现，当对应虚拟地址对应的叶子 PTE 拥有 `PTE_C`，申请新的物理页，并把共享页的数据复制新的物理页，并把物理页与虚拟地址产生映射，然后把复制共享页的权限位，添加 `PTE_W`，移除 `PTE_C`，最后不要忘了调用 `kfree` 减少引用计数或者是说是释放

原本的 `vmfault`

```c
uint64
vmfault(pagetable_t pagetable, uint64 psz, uint64 va, int read)
{
    uint64 mem;

    if (va >= psz)
        return 0;
    va = PGROUNDDOWN(va);
    if (ismapped(pagetable, va)) {
        return 0;
    }
    mem = (uint64)kalloc();
    if (mem == 0)
        return 0;
    memset((void *)mem, 0, PGSIZE);
    if (mappages(pagetable, va, PGSIZE, mem, PTE_W | PTE_U | PTE_R) != 0) {
        kfree((void *)mem);
        return 0;
    }
    return mem;
    }
```

修改后的 `vmfault`

```c
uint64
vmfault(pagetable_t pagetable, uint64 psz, uint64 va, int read)
{
    uint64 mem;

    if (va >= psz)
        return 0;
    va = PGROUNDDOWN(va);
    pte_t *pte = walk(pagetable, va, 0);
    if (ismapped(pagetable, va)) {
        return 0;
    }
    mem = (uint64)kalloc();
    if (mem == 0)
        return 0;
    if (pte != 0 && *pte & PTE_C) {
        uint64 pa = PTE2PA(*pte);
        memmove((void *)mem, (void *)pa, PGSIZE);
        uint64 flags = PTE_FLAGS(*pte);
        *pte = PA2PTE(mem);
        *pte |= flags;
        *pte |= PTE_W;
        *pte &= ~PTE_C;
        kfree((void *)pa); 
    } else {
        memset((void *)mem, 0, PGSIZE);
        if (mappages(pagetable, va, PGSIZE, mem, PTE_W | PTE_U | PTE_R) != 0) {
            kfree((void *)mem);
            return 0;
        }
    }

    return mem;
}
int
ismapped(pagetable_t pagetable, uint64 va)
{
    pte_t *pte = walk(pagetable, va, 0);
    if (pte == 0) {
        return 0;
    }
    if ((*pte & PTE_V) && !(*pte & PTE_C)) {
        return 1;
    }
    return 0;
}
```

需要特别注意的是要把 `copyout` 的逻辑同样修改了，与 `vmfault` 类似，不再赘述

这样，这个 lab 基本完成了

## 最后

COW 的实现应该说是对之前虚拟内存和系统调用知识的复习和巩固，但 COW 的机制十分重要，与后续的 TLB 实现息息相关
