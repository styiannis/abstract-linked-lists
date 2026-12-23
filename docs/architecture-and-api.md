# Architecture and API

**Last verified:** 2026-12-23 · v1.3.0

## One pointer as the whole base

`ISinglyLinkedListNode` declares a single property:

```typescript
export interface ISinglyLinkedListNode {
  next: ISinglyLinkedListNode | null;
}
```

`IDoublyLinkedListNode` adds `previous` and nothing else. There is no value
field, no key, no identifier and no reference back to the containing list.
Everything the library offers is built on top of that, and the size of the
abstraction is the point: a node small enough to carry no assumptions is a node
that any object can become by extending it.

A singly linked node adds one field to the object it extends, a doubly linked
node two.

Because the node is the caller's own object, the caller never has to search for
it. On a doubly linked list, nothing else is needed either: the node's
`previous` and `next` are the two neighbours to relink, so `detach()` is a few
pointer assignments. A singly linked node knows only its `next`, so
`detach(predecessor)` takes the predecessor from the caller, and a caller
without it has to walk from `head` to find it.

What the node does not hold is a reference to its list, so `detach()` cannot
update the list's `size`, `head` or `tail`. The list's own removals, `shiftNode`
and `popNode`, update both, but only at the ends. A node between two others is
detached and counted out by the caller, as
[Getting started](getting-started.md#remove-a-node-you-are-already-holding)
shows. The reference is left out on purpose, because it would add another
pointer to every node.

## Two layers

`src/` divides into `core/` and `classes/`. The `core/` layer is written as
small independent functions over plain objects, each with behaviour and cost
that can be checked in the function itself. The classes and the tooling sit on
top of that layer rather than inside it.

```
src/
├── core/
│   ├── singly-linked-list/{node,list,iterators}.ts
│   └── doubly-linked-list/{node,list,iterators}.ts
├── classes/
│   ├── abstract/       five abstract classes
│   └── {Singly,Doubly}LinkedList{,Node}.ts
└── types.ts            the five interfaces
```

The `classes/` layer contains no algorithm. `DoublyLinkedList.popNode` is
`return popNode(this)` and every other list operation follows the same pattern.
What the layer adds is a generic parameter that names the node type itself
(`DoublyLinkedList<Item>`, where the list functions take
`IDoublyLinkedList<Item>`), the `Symbol.iterator` implementation, and methods,
so that a call reads `list.pushNode(node)` rather than `pushNode(list, node)`.

The two layers interoperate directly, because the classes satisfy the same
interfaces the functions accept:

```typescript
import {
  DoublyLinkedList,
  DoublyLinkedListNode,
  doublyLinkedList,
} from 'abstract-linked-lists';

class Item extends DoublyLinkedListNode {
  constructor(public readonly v: number) {
    super();
  }
}

const list = new DoublyLinkedList<Item>();

doublyLinkedList.list.pushNode(list, new Item(1));

console.log(doublyLinkedList.list.nodeAt(list, 0)?.v); // 1
```

Because they interoperate, which of the two a caller uses is normally a matter
of the style the surrounding code is written in. The exception is inheritance. A
class extends one base, so an object already extending something else cannot
also extend `DoublyLinkedListNode` — but it can still carry a `next` and
`previous` field, satisfy `IDoublyLinkedListNode` structurally, and be handed to
`doublyLinkedList.list` unmodified:

```typescript
import {
  doublyLinkedList,
  type IDoublyLinkedList,
  type IDoublyLinkedListNode,
} from 'abstract-linked-lists';

class Widget {
  constructor(public readonly label: string) {}
}

class WidgetNode extends Widget implements IDoublyLinkedListNode {
  next: WidgetNode | null = null;
  previous: WidgetNode | null = null;
}

const widgets = doublyLinkedList.list.create<IDoublyLinkedList<WidgetNode>>();

doublyLinkedList.list.pushNode(widgets, new WidgetNode('a'));
doublyLinkedList.list.pushNode(widgets, new WidgetNode('b'));

console.log(widgets.size, widgets.head?.label, widgets.tail?.label); // 2 a b
```

`core/doubly-linked-list/iterators.inOrder` shows the same reuse one level down:
forward traversal of a doubly linked list is forward traversal of a singly
linked list, so the function delegates to it instead of restating the loop.

## The public surface

The package root exports the classes, the core namespaces and the interfaces.
Each structure is additionally published as a subpath of its own, and each of
its three modules under one more — eight subpaths in all:
`abstract-linked-lists/singly-linked-list` and
`abstract-linked-lists/doubly-linked-list`, each with `/list`, `/node` and
`/iterators` beneath it.

| Export                                                         | Kind      |
| -------------------------------------------------------------- | --------- |
| `SinglyLinkedList<N>` `DoublyLinkedList<N>`                    | class     |
| `SinglyLinkedListNode` `DoublyLinkedListNode`                  | class     |
| `AbstractLinkedList<N>`                                        | abstract  |
| `AbstractSinglyLinkedList<N>` `AbstractDoublyLinkedList<N>`    | abstract  |
| `AbstractSinglyLinkedListNode` `AbstractDoublyLinkedListNode`  | abstract  |
| `singlyLinkedList` `doublyLinkedList`                          | namespace |
| `ILinkedList<N>` `ISinglyLinkedList<N>` `IDoublyLinkedList<N>` | interface |
| `ISinglyLinkedListNode` `IDoublyLinkedListNode`                | interface |

Each namespace holds `list`, `node` and `iterators`. `list` provides `create`,
`clear`, `nodeAt`, `pushNode`, `unshiftNode`, `popNode` and `shiftNode`; `node`
provides `create` and `detach`; `iterators` provides `inOrder` and
`inReverseOrder`.

## Complexity, as implemented

| Operation        | Singly                        | Doubly                |
| ---------------- | ----------------------------- | --------------------- |
| `pushNode`       | `O(1)`                        | `O(1)`                |
| `unshiftNode`    | `O(1)`                        | `O(1)`                |
| `shiftNode`      | `O(1)`                        | `O(1)`                |
| `popNode`        | `O(n)`                        | `O(1)`                |
| `nodeAt(k)`      | `O(k)`                        | `O(min(k, n - k))`    |
| `clear`          | `O(n)`                        | `O(n)`                |
| `detach`         | `O(1)`, given the predecessor | `O(1)`                |
| `inOrder`        | `O(n)` / `O(1)` space         | `O(n)` / `O(1)` space |
| `inReverseOrder` | `O(n)` / `O(n)` space         | `O(n)` / `O(1)` space |

Three rows need an explanation. `popNode` on a singly linked list walks
from the head to find the predecessor of the tail, so a stack built on one
pushes and pops at the head, where both are `O(1)`; one that pops at the tail
pays `O(n)` per pop. `inReverseOrder` on a singly linked list allocates an array
of every node, which is the only allocation the library makes that grows with
the data. And `clear` visits every node to set its pointers to `null`, so that
no node leaves the list still pointing into it. Resetting `size`, `head` and
`tail` alone would be constant time.

## Extending

Three routes, for three different intentions.

**Subclass a concrete class** when the structure is right and the API is missing
something. What the list deliberately has no notion of is a lookup — `pushNode`
takes a node and nothing indexes it — so a lookup is the addition shown here,
layered over the removal the list already performs:

```typescript
import { DoublyLinkedList, DoublyLinkedListNode } from 'abstract-linked-lists';

class IndexedList<
  N extends DoublyLinkedListNode & { key: string },
> extends DoublyLinkedList<N> {
  private readonly index = new Map<string, N>();

  override pushNode(node: N) {
    this.index.set(node.key, node);
    super.pushNode(node);
  }

  override unshiftNode(node: N) {
    this.index.set(node.key, node);
    super.unshiftNode(node);
  }

  removeByKey(key: string) {
    const node = this.index.get(key);
    if (!node) {
      return;
    }
    this.index.delete(key);
    if (node === this.head) {
      return this.shiftNode();
    }
    if (node === this.tail) {
      return this.popNode();
    }
    node.detach();
    this.size -= 1;
    return node;
  }
}

class Entry extends DoublyLinkedListNode {
  constructor(public readonly key: string) {
    super();
  }
}

const cache = new IndexedList<Entry>();

cache.pushNode(new Entry('a'));
cache.pushNode(new Entry('b'));

console.log(cache.removeByKey('a')?.key, cache.size); // a 1
console.log(cache.removeByKey('a')); // undefined
```

The `Map` answers the question the list cannot — which node carries this key.
The rest is constant time and returns the node, as `shiftNode` and `popNode` do:
the ends go through them, and a node between two others is detached and counted
out. Nothing here re-implements a pointer update the list already performs.

What `IndexedList` does not cover is every way out. `popNode`, `shiftNode`,
`clear` and a bare `detach()` all leave the index untouched, so a node removed
through one of them stays in it. A later `removeByKey` finds and returns it,
even though it has already left the list, and decrements `size` again for a
node that `popNode`, `shiftNode` or `clear` had already counted out. A subclass
that must stay correct under every mutator overrides all of them. This example
shows the delegation, not the whole maintenance burden.

**Implement an abstract class** when the storage or the invariants are your own
— a list that maintains sorted order on insertion, or one whose nodes are not
objects of yours at all. `AbstractLinkedList<N>` requires `[Symbol.iterator]`,
`clear`, `nodeAt`, `pushNode`, `unshiftNode`, `popNode` and `shiftNode`.
`AbstractSinglyLinkedList` and `AbstractDoublyLinkedList` add nothing but the
node-type constraint. Every list member is common to both structures. The two
differ in what an operation costs, not in what it is called or what it is
passed. The abstract signature declares `[Symbol.iterator](reversed?: boolean)`.
`for...of` passes no argument, so an implementation iterates forward when
`reversed` is omitted.

The interfaces are the third route and the lightest: a type that satisfies
`IDoublyLinkedList<N>` can be passed to every function in `doublyLinkedList.list`
without inheriting from anything.

## Tooling

TypeScript 5.9 in `strict` mode with `exactOptionalPropertyTypes` and
`noUncheckedIndexedAccess`. Rollup runs four times: the ES build, the CommonJS
build, and a declaration tree for each of them. All four run with
`preserveModules`, so the output keeps the layout of `src/`, minus the files
that would come out empty, and all four label their output by extension — `.mjs`
and `.d.mts` on the ES side, `.cjs` and `.d.cts` on the CommonJS side.

Two scripts check the result. `check-declared-paths` verifies that every path
declared in `package.json` under `source`, `main`, `module`, `types` and
`exports` exists, and that each entry point carries the extension of the module
system it is declared for. `check-dist-loads` loads the two built root files,
the CommonJS one with `require` and the ES one with `import`. Jest covers both
layers, and `npm run verify` runs the type check, the linter, the build and both
checks in sequence.
