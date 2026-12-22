# Abstract Linked Lists

[![NPM Version](https://img.shields.io/npm/v/abstract-linked-lists)](https://www.npmjs.com/package/abstract-linked-lists)
[![Coverage Status](https://img.shields.io/coverallsCoverage/github/styiannis/abstract-linked-lists)](https://coveralls.io/github/styiannis/abstract-linked-lists?branch=main)

Singly and doubly linked lists for TypeScript in which **your object is the
node**. The pointers live on the object itself, so a list holds your objects
directly, with no per-element wrapper to allocate.

Each structure is available as a class and as the plain functions the class
delegates to.

## Install

```bash
npm install abstract-linked-lists
```

`yarn add` and `pnpm add` work the same way. The package requires Node 18.12 or
later, and ships an ES build and a CommonJS build with type definitions for
each.

## The node is the abstraction

A `SinglyLinkedListNode` has exactly one property, `next`. A
`DoublyLinkedListNode` has two, `previous` and `next`. Neither has a value
field, because the value is whatever you extend the node with:

```typescript
import { DoublyLinkedList, DoublyLinkedListNode } from 'abstract-linked-lists';

class TaskNode extends DoublyLinkedListNode {
  constructor(public readonly name: string) {
    super();
  }
}

const queue = new DoublyLinkedList<TaskNode>();

const fetchTask = new TaskNode('fetch');

queue.pushNode(fetchTask);
queue.pushNode(new TaskNode('parse'));

queue.unshiftNode(new TaskNode('auth'));

console.log(queue.size); // 3
console.log(queue.head?.name, queue.tail?.name); // auth parse

for (const node of queue) {
  console.log(node.name); // auth, fetch, parse
}

for (const node of queue[Symbol.iterator](true)) {
  console.log(node.name); // parse, fetch, auth
}
```

The generic parameter carries the subclass through, so `head`, `tail`, `nodeAt`
and the iterators all return `TaskNode`. Push nodes through that type: assigned
to a plain `DoublyLinkedList`, the same list accepts any node.

## Two layers over the same structures

The classes above delegate to a layer of plain functions that operate on plain
objects. That layer is exported as well, for code that would rather not
allocate class instances:

```typescript
import {
  singlyLinkedList,
  type ISinglyLinkedList,
  type ISinglyLinkedListNode,
} from 'abstract-linked-lists';

const { iterators, list: sll, node: sllNode } = singlyLinkedList;

interface Entry extends ISinglyLinkedListNode {
  key: string;
}

const list = sll.create<ISinglyLinkedList<Entry>>();

for (const key of ['x', 'y', 'z']) {
  sll.pushNode(list, { ...sllNode.create(), key });
}

console.log(list.size, list.head?.key, list.tail?.key); // 3 x z
const reversed = [...iterators.inReverseOrder(list.head)].map((n) => n.key);
console.log(reversed); // [ 'z', 'y', 'x' ]
```

A doubly linked list also fits the singly linked types. Change it only with
`doublyLinkedList`, since the singly linked functions update `next` alone.

## Importing

Everything the package exports is available from its root:

```typescript
import {
  SinglyLinkedList, // class
  DoublyLinkedList, // class
  SinglyLinkedListNode, // class, to extend with your own fields
  DoublyLinkedListNode, // class, to extend with your own fields
  singlyLinkedList, // the functions SinglyLinkedList delegates to
  doublyLinkedList, // the functions DoublyLinkedList delegates to
  type ISinglyLinkedListNode, // { next }
  type IDoublyLinkedListNode, // { previous, next }
} from 'abstract-linked-lists';
```

The same root exports the five abstract classes listed under
[Writing your own implementation](#writing-your-own-implementation) and the
list interfaces `ILinkedList`, `ISinglyLinkedList` and `IDoublyLinkedList`.

Each structure is additionally published under its own subpath, and each of its
modules (`list`, `node`, `iterators`) under one more, for code that should
carry nothing else:

```typescript
import * as dll from 'abstract-linked-lists/doubly-linked-list';
import { pushNode } from 'abstract-linked-lists/doubly-linked-list/list';

console.log(pushNode === dll.list.pushNode); // true
```

TypeScript resolves the subpaths under `moduleResolution` `node16`, `nodenext`
or `bundler`; under `node10`, import from the root.

## API

`SinglyLinkedList<N>` and `DoublyLinkedList<N>` expose the same members, and
their nodes the same `detach`. They differ in what those cost, and a singly
linked `detach` takes the predecessor:

| Member                         | Singly                                  | Doubly             |
| ------------------------------ | --------------------------------------- | ------------------ |
| `size` `head` `tail`           | ✓                                       | ✓                  |
| `pushNode(node)`               | `O(1)`                                  | `O(1)`             |
| `unshiftNode(node)`            | `O(1)`                                  | `O(1)`             |
| `shiftNode()`                  | `O(1)`                                  | `O(1)`             |
| `popNode()`                    | `O(n)`                                  | `O(1)`             |
| `nodeAt(k)`                    | `O(k)`                                  | `O(min(k, n - k))` |
| `clear()`                      | `O(n)`                                  | `O(n)`             |
| `[Symbol.iterator](reversed?)` | `O(n)`                                  | `O(n)`             |
| `node.detach(...)`             | `O(1)`, caller supplies the predecessor | `O(1)`             |

Reverse iteration on a singly linked list first copies every node onto a stack,
so it takes `O(n)` space. On a doubly linked list it follows the `previous`
pointers in constant space.

`clear()` sets every node's pointers to `null`, then resets `size`, `head` and
`tail`. Visiting every node is what makes it `O(n)`.

### Detaching a node

`node.detach(...)` relinks the node's neighbours and resets the node's own
pointers. It does not touch the list: `size`, `head` and `tail` keep their
values, even when the node was the list's `head` or `tail`. On a singly linked
list, `detach(predecessor)` first checks that `predecessor.next` is the node,
and does nothing if it is not. Passing `null` for a node that has a predecessor
leaves that predecessor pointing at the node.

The lists have no method that removes a node from between two others. Detaching
it and decrementing `size` does, and
[the getting-started guide](https://github.com/styiannis/abstract-linked-lists/blob/v1.3.0/docs/getting-started.md#remove-a-node-you-are-already-holding)
shows a function that covers the ends as well.

### What happens instead of an error

The library throws no errors of its own. An index that is not an integer or is
out of range, and a removal from an empty list, return `undefined`. No call that
takes a node checks that it belongs to the list: a node from another list is
acted on as though it belonged, and both lists can be left inconsistent. Adding
a node that is already in the list is not caught either, and breaks the chain.
A value the types do not allow, passed from JavaScript or through a cast, is
not caught either. It may be accepted silently, or JavaScript may throw a
`TypeError` partway through the call, as with `null`. Changes made before the
error stay.
[The FAQ](https://github.com/styiannis/abstract-linked-lists/blob/v1.3.0/docs/faq.md#what-happens-instead-of-an-error)
lists every such case.

### Writing your own implementation

`SinglyLinkedList<N>` and `DoublyLinkedList<N>` extend
`AbstractSinglyLinkedList<N>` and `AbstractDoublyLinkedList<N>`, which both
extend `AbstractLinkedList<N>`. Those three and the two abstract node classes,
`AbstractSinglyLinkedListNode` and `AbstractDoublyLinkedListNode`, are exported
for implementations of your own.

## When not to use it

A linked list pays for its constant-time edits with a pointer in every node and
a walk for every traversal. What follows are the cases where nothing is bought
with them.

| If this describes the problem                     | Reach for                                                                                                                                                                              |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mostly traversal or indexing                      | an `Array` — a traversal visits every element of either, but only the array can reach one without passing the rest                                                                     |
| Elements are appended and iterated, never removed | an `Array` — it does both without a pointer on every element                                                                                                                           |
| Elements are looked up by key                     | a `Map`, alone or kept beside the list — `pushNode` indexes nothing, and there is no `find`                                                                                            |
| A container that owns its values                  | a wrapper written on top — `pushNode` takes a node, not a value, and there is no `push(value)`, `indexOf` or `filter`                                                                  |
| Removal from the tail of a singly linked list     | `DoublyLinkedList` — the singly linked `popNode` walks the whole list to reach the tail's predecessor, while the doubly linked one pops in constant time for one more pointer per node |
| One object in two lists at once                   | a separate node per list — a node has one set of pointers, and pushing it into a second list overwrites them                                                                           |

## Documentation

- [Guides, the FAQ and the architecture write-up](https://github.com/styiannis/abstract-linked-lists/tree/v1.3.0/docs)
  — getting a list running, the behaviour that surprises people, and how the
  library is built.
- [The generated API reference](https://styiannis.github.io/abstract-linked-lists/)
  — every signature and every type.
- [Open an issue](https://github.com/styiannis/abstract-linked-lists/issues)
  for a question or a bug report.

Released under the
[MIT License](https://github.com/styiannis/abstract-linked-lists/blob/main/LICENSE).
