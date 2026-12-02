---
title: 现代 C++ 学习笔记
subtitle: Modern C++
date: 2026-12-02T15:14:13+08:00
slug: modern-c++-note
draft: false
description:
keywords:
weight: 0
categories:
  - 学习
collections:
  - C++
tags:
  - C++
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

漫漫长路...

</p>

<p style="font-size: 13px; color: light-dark(#888, #9aa3b2); letter-spacing: .1em; text-align: right; margin: 40px 0 0;">— 2026/12/2</p>

</div>


## 类型系统和类型推导

### auto 与 decltype

`auto` 从初始化表达式中推导变量类型

推导时，忽略 `const` 与引用，若需要 `const` 和引用需要显示标注

```cpp
const int a = 10; // const int
int& b = a; // int&

auto c = a; // int
auto d = b; // int
```

`decltype` 与 `auto` 最大的区别就在于 `decltype` 不会简单的去掉引用和 const，而是精准保留信息

```cpp
const int a = 10;
int& b = a;

decltype(a) c = a; // const int
decltype(d) d = b; // int& 
```

C++ 将表达式分为三类，三类对应的 decltype 推导规则不同

|            类别             |                含义                |
| :-------------------------: | :--------------------------------: |
|    lvalue（left value）     |        占据固定内存，可定位        |
|  xvalue（expiring value）   |     有身份、资源可被复用的对象     |
| prvalue（pure right value） | 无固定内存的用于计算或初始化的纯值 |

一个重要的规则是

```cpp
int x = 0;
decltype(x) a = 10; // int
decltype((x)) b = a; // int&
```

当我们希望函数返回值需要完美保存时，可以使用 `decltype(auto)`

### enum class

**enum class**的出现是为了解决 C 中**enum**的缺陷

1. 枚举值会注入枚举所在的作用域，易产生冲突
2. 枚举值会隐式转换为整数，类型安全形同虚设
3. 底层类型不确定

`enum class` 显式作用域，禁止隐式转化，底层类型明确（默认为 int）且可指定

```cpp
enum class Color : uint8_t{
    Red = 1,
    Green = 2,
    Blue = 4
}
Color c = Color::Red;
int n = static_cast<int>(Color::Red);
```

C++20 引入 `using enum` 避免反复写 Color

```cpp
void foo(){
    using enum Color; //仅在当前作用域生效
    Color c = Red;
}
```

C++23 引入了 `std::to_underlying()` 可简化转换

```cpp
auto raw = std::to_underlying(Color::Red); //uint8_t
```

### using + 类型别名

`using X = Y` 相当于 `typedef Y X` 的上位替代
`using` 支持别名模板，但 `typedef` 不支持

```cpp
template<typename T>
using Vec = std::vector<T,MyAlloc<T>>;
```

### constexpr 与 consteval

`constexpr` 表示如果这个函数满足常量表达式的要求时，可以在编译期执行。相当于只是建议，不是强制

且 `constexpr` 要求其值在编译期确定

`constexpr` 的一个常见用法就是用来替代 `#define` 宏

`constexpr` 还可以用来修饰类构造函数和成员函数。使用 `constexpr` 的优势在于编译期就会把值算好，放在 `.rodata` 中，运行期没有构造函数调用指令

`consteval` 是 C++20 引入的关键字，相当于 `constexpr` 的严格版本，必须在编译期把值算出来，因此我们应保证它修饰的函数一定能编译期计算，否则报错

`if constexpr(expression)` 其中的 `expression` 必须在编译期计算为 `bool`，最终生成的运行期指令只会生成其中一条分支

### Type Traits

**Type Traits** 的核心思想是：把类型作为输入，在编译期对类型进行查询、判断或交换

#### 类型判断

判断是否为整数类型

```cpp
std::is_integral_v<int> // true
std::is_integral_v<char> // true
std::is_integral_v<bool> // true
std::is_integral_v<double> // false
```

判断是否为整数类型

```cpp
std::is_floating_point_v<float> // true
std::is_floating_point_v<double> // true
std::is_floating_point_v<long double> // true
std::is_floating_point_v<float> // false
```

判断是否为算术类型（算术类型包括整型和浮点型）

```cpp
std::is_arithmetic_v<double> // true
std::is_arithmetic_v<bool> // true
```

判断是否为指针

```cpp
std::is_pointer_v<int*> // true
std::is_pointer_v<int> // false
std::is_pointer_v<int&> // false
```

判断是否为引用

```cpp
std::is_reference_v<int&> // true
std::is_reference_v<int&&> // true
std::is_reference_v<int> // false
//细化
std::is_lvalue_reference_v<int&>
std::is_rvalue_reference_v<int&&>
```

判断是否为**const**

```cpp
std::is_const_v<const int> // true
std::is_const_v<int> // false
std::is_const_v<const int&> // false 注意
```

#### 类型转换

根据原类型生成一个新类型

常见函数

```cpp
std::remove_const_t<const int> // int
std::remove_reference_t<int&> // int
std::remove_cv_t<const volatile int> // int
std::remove_cvref_t<const int&> // int
std::add_const_t<int> // const int
std::add_volatile_t<int> // volatile int
std::add_volatile_t<int> // volatile int
std::add_pointer_t<int>   // int*
std::remove_pointer_t<int*>       // int
```

#### 类型关系

常见函数

判断类型相同

```cpp
std::is_same_v<int,int> // true
std::is_same_v<int,double> // false
std::is_same_v<int,const int> // false
```

判断继承关系

```cpp
std::is_base_of_v<Base,Derived> // true
```

判断隐式转换

```cpp
std::is_convertible_v<int,double> // true
```

C++20 引入了 Concepts
能把类型约束直接写在模板声明中

```cpp
template <typename T>
concept Integer = std::is_integral_v<T>;

template <Integer T>
T add (T a, T b){
    return a + b;
}
```

#### Type Traits 实现原理

其主要原理是模板特化

**模板特化** 是指为某些特定模板参数专门提供实现

以 `is_pointer_v` 为例

```cpp
template <typename T>
struct is_pointer<T>{
    static constexpr bool value = false;
}
template <typename T>
struct is_pointer<T*>{
    static constexpr bool value = true;
}
```

当传入指针时，便会进入特化版本，返回 `true`

## 移动语义

### 值类别

#### 左值

左值可以认为是一个具有内存地址且可被识别的值
如：

```cpp
int x = 10;
int arr[3]{1,2,3};
```

那么下列都是左值

```cpp
x;
arr[0];
*p;
++x;
```

> `++x` 是左值，`x++` 却是右值，这是因为 `++x` 的行为是先 `x += 1`，然后把 `x` 返回，而 `x++` 的行为是先返回与 `x` 相同的数值，再执行 `x+= 1`

#### 左值引用

左值应用相当于一个好用的指针，用于绑定左值

```cpp
int x = 10;
int& ref = x;
```

但可以写这样的代码

```cpp
const int& ref = 10;
```

实际上是编译器生成了一个临时变量

#### 右值

右值表示一个临时的值，右值实际上纯右值和将亡值的统称。
如：

```cpp
int x = 10;
10;
x + 1;
x++;
std::string("Hello")
```

#### 右值引用

右值引用是一个十分重要的概念，是 C++ 实现完美转发和移动语义的必要条件。

在对变量进行初始化时，我们希望，当时实际允许时，能对内存中的数据进行移动，而不是进行复制，因为复制开销大，而且如果涉及指针，可能导致两个指针同时管理一块内存，极有可能导致不安全行为。而右值引用就是区别能否移动的关键。

在使用移动语义时，我们会用到 `std::move(val)`，它的作用并非移动，而是将 `val` 变成右值引用，而实际移动的逻辑在接收的构造函数中。

为了实现移动语义，我们需要实现

```CPP
class Class {
public:
    Class(const Class&);
    Class(Class&&) noexcept;

    Class& operator=(const Class&);
    Class& operator=(Class&&) noexcept;

    ~Class();
};
```

这五个函数通常被称为**Rule of Five**
而现代 C++ 更推荐**Rule of Zero**，即使用 `std::vector`，`std::string` 和智能指针等资源管理类型，让编译器自动处理

### 引用折叠

引用折叠是完美转发和万能引用的基础

由于有两种引用，且 C++ 中不存在引用的引用，所以需要折叠
折叠规则一句话：**当发生引用折叠时，只有两个都是右值引用时，才为右值引用**

比如

```cpp
using T1 = int&;
using T2 = T1&; // T2 = int&
using T3 = T2&&; // T3 = int&
using T4 = int&&; 
using T5 = T4&&; // T5 = int&&
```

### 转发引用

转发引用（Forwarding Reference）又被成为万能引用

转发引用的作用是区分左值引用和右值引用，想象这么一个场景，我们需要对传入的引用进行不同的处理，在分发到 `process` 函数处理之前，还需要在 `wrapper` 函数中统一处理

这是我们就需要将 `wrapper` 声明为

```
template <typename T>
void wrapper(T&& x){

}
```

这样写就能做到传入右值就是右值引用，传入左值，就是左值引用了。

> 这其中的原理就是引用折叠

如果我们需要在 `wrapper` 中调用 `process` 时，应该写为

```
process(std::forward<T>(x));
```

`std::forward<T>()` 再转发是恢复原本值得类别

> 如果不使用 `forward`，那么 `x` 就一定是左值

### 使用注意事项

1. 尽量使用范围 for
2. 尽可能提前 reverse
3. 尽快能使用标准库算法

## 迭代器

C++ 中的迭代器分为五类

- **Random Access Iterator** 随机访问迭代器
支持跳转任意位置，下标访问

如：vector,array,deque

- **Bidirectional Iterator** 双端访问迭代器
支持加减运算，但不支持任意跳转

如：map,set,list

- **Forward Iterator** 前向迭代器
支持前向移动

如：forward_list

- **Input Iterator** 输入迭代器
用于读取数据

如：istream_iterator

- **Output Iterator** 输出迭代器
向目标位置写入数据

继承关系：Input Iterator < Forward Iterator < Bidirectional Iterator < Random Access Iterator

> Input Iterator 只能单向访问一次，Forward Iterator 可单向访问多次，Bidirectional 可双向访问多次，Random Access Iterator 可随机访问。至于 Output Iterator 不属于这套继承关系

如：ostream_iterator

在 C++20 中还引入了 **Contiguous Iterator**（连续迭代器），其保证迭代器访问的元素是连续存储的

常见算法对迭代器的要求

|     算法      |       迭代器要求       |
| :-----------: | :--------------------: |
|    `find`     |       输入迭代器       |
|    `count`    |       输入迭代器       |
|    `copy`     | 输入迭代器和输出迭代器 |
|   `reverse`   |       双向迭代器       |
|    `sort`     |       双向迭代器       |
| `lower_bound` |       前向迭代器       |

## STL 容器

### 静态数组 **array**

实际是对 C 数组的封装，可参与 STL 算法
其迭代器为 `LegacyRandomAccessIterator`
初始化 `array`

```cpp
std::array<int,3> = {1,2,3};
```

这里使用了非类型模板参数，这样不同长度的 `array` 就是属于不同类型，更重要的是，`array` 的大小编译期就可以确定，也保证 `array` 是定长的
`array` 在内存上是连续存储的，使用 `data()` 成员函数可以拿到裸指针

### 动态数组 **vector**

这是最常用的容器了。其迭代器为 `LegacyRandomAccessIterator`，
`vector` 声明为

```cpp
template<
    class T,
    class Allocator = std::allocator<T>
> class vector;
```

`Allocator` 可以让我们自定义内存分配策略，但大概在性能极度敏感的场景下才可能使用

`vector` 在内存上是连续存储的，使用 `data()` 成员函数可以拿到裸指针

> 值得一提的是，`vector` 对 `vector<bool>` 做了偏特化（~~实际是脑残设计~~），为了省空间，把 `bool` 存在单个 bit 内，导致 `vector<bool>` 的实际行为与预期相差甚远，当需要使用 `vector<bool>` 时，使用 `vector<uint8_t>` 替代是个不错的选择

### 双端队列 **deque**

`deque` 在功能上与 `vector` 相似，都能实现随机访问。
在实现上，两者有很大的区别，`vector` 是一块连续的内存，而 `deque` 的原理是声明了多个固定大小的内存块和一个额外的管理结构记录内存块的位置。
`deque` 与 `vector` 差异主要在：

1. `deque` 头尾删除和插入的时间复杂度为 $O(1)$，而 `vector` 为 头插时间复杂度 $O(n)$
2. `deque` 在内存上不连续，这一点十分重要

正因为 `deque` 内存不连续，故不提供 `data()` 成员函数访

`deque` 能随机访问，其迭代器也是 `LegacyRandomAccessIterator`

```cpp
template<
    class T,
    class Allocator = std::allocator<T>
> class deque;
```

同样地，`deque` 也支持自定义内存分配器

### 双向链表 **list**

双向链表的优势在在于插删的时间复杂度为 $O(1)$，但 `list` 的迭代器为 `LegacyBidirectionalIterator`，仅支持加减法。

```cpp
template<
    class T,
    class Allocator = std::allocator<T>
> class list;
```

同样地，`list` 也支持自定义内存分配器

### 单向链表 **forward_list**

单向链表仅支持单向访问，其迭代器为 `LegacyForwardIterator`，就实际使用而言，估计没人会用，因为有 `list` 作为上位替代

```cpp
template<
    class T,
    class Allocator = std::allocator<T>
> class forward_list;
```

同样地，`forward_list` 也支持自定义内存分配器

### 有序映射 **map**

`map` 的底层实现为红黑树，它会根据键进行排序，迭代器为 `LegacyBidirectionalIterator`

```cpp
template<
    class Key,
    class T,
    class Compare = std::less<Key>,
    class Allocator = std::allocator<std::pair<const Key, T>>
> class map;
```

可以自定义排序和分配器，标准库提供了 `std::less`（升序）和 `std::greater`（降序）

> 这里的 `greater` 和 `less` 应理解为先排哪类元素

### 有序集合 **set**

`set` 的底层实现为红黑树，其内的元素不能重复，且会自动排序

`set` 的迭代器 `LegacyBidirectionalIterator`

```cpp
template<
    class Key,
    class Compare = std::less<Key>,
    class Allocator = std::allocator<Key>
> class set;
```

同样可以自定义排序规则和内存分配器

### 无序映射 **unordered_map**

**神中神，夯中夯！**

底层使用哈希表，$O(1)$ 的查找时间复杂度，是算法题中的常客，为所有的基本类型和 `std::string` 提供了支持
其迭代器为 `LegacyForwardIterator`

```cpp
template<
    class Key,
    class T,
    class Hash = std::hash<Key>,
    class KeyEqual = std::equal_to<Key>,
    class Allocator = std::allocator<std::pair<const Key, T>>
> class unordered_map;
```

可自定义 `Hash`，比较函数和内存分配器

### 无序集合 **unordered_set**

底层实现为哈希表，同样很有用，毕竟没人能拒绝 $O(1)$ 的查找时间复杂度。`unordered_set` 也去重利器
其迭代器为**LegacyForwardIterator**

```cpp
template<
    class Key,
    class Hash = std::hash<Key>,
    class KeyEqual = std::equal_to<Key>,
    class Allocator = std::allocator<Key>
> class unordered_set;
```

同样可自定义 `Hash`，比较函数和内存分配器

### 优先队列 **priority_queue**

优先队列或者堆保证了堆顶的元素满足 `Compare` 定义的规则
不可使用迭代器

```cpp
template<
    class T,
    class Container = std::vector<T>,
    class Compare = std::less<typename Container::value_type>
> class priority_queue;
```

`Container` 一般就是 `vector`(`vector<bool>` 除外)

可自定义 `Compare` 来变成小顶堆

## STL 算法

在使用 STL 容器时，要尽可能使用 STL 算法，毕竟，你大概不会比写标准库这群人厉害。

1. 排序 **sort**

- 定义

```cpp
template< class RandomIt >
void sort( RandomIt first, RandomIt last );
```

```cpp
template< class RandomIt, class Compare >
void sort( RandomIt first, RandomIt last, Compare comp );
```

可自定义排序规则，默认为升序

- 迭代器要求必须为 `Random Access Iterator`
- 时间复杂度 $O(nlogn)$

`sort` 时不稳定排序，如需稳定排序，可使用 `std::stable_sort()`

`sort` 的一个变体是 `std::partial_sort(first,middle,last)`，它的作用是在 `[first,last)` 内搜索元素，在 `[first,middle)` 内排序

`sort` 还有一个变体是 `std::nth_element(first,middle,last)`，作用是在 `[first,last)` 内保证 `middle` 对应的元素左边的元素都小于它，右边的元素都大于它，但两侧不保证有序，时间复杂度为 $O(n)$

2. 查找 **find**

`find` 是线性查找，时间复杂度为 $O(n)$

`find_if` 是按照条件查找，时间复杂度同样为 $O(n)$

`binary_search` 是二分查找，时间复杂度为 $O(log n)$，返回 `bool`

> 其实如果查找的是链表，时间复杂度会增加为 $O(n)$

`lower_bound` 和 `upper_bound` 同样是二分查找，返回迭代器

线性查找通常 `Input Iterator` 便可，但二分查找则需要 `Forward Iterator`

