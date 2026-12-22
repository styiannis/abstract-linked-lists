import { ISinglyLinkedList } from '../../types';

/**
 * Creates a new singly linked list instance.
 *
 * The new list is a plain object with only the fields of `ISinglyLinkedList`
 * (`size`, `head` and `tail`), even if `L` declares more.
 *
 * @typeParam L - The type of the list.
 * @returns A new singly linked list instance.
 */
export function create<L extends ISinglyLinkedList>() {
  return { size: 0, head: null, tail: null } as L;
}

/**
 * Clears a singly linked list, detaching every node.
 *
 * - Time Complexity: `O(n)`
 * - Space Complexity: `O(1)`
 *
 * @typeParam L - The type of the list.
 * @param instance - The list instance.
 */
export function clear<L extends ISinglyLinkedList>(instance: L) {
  let node = instance.head;

  try {
    while (node) {
      const next = node.next;
      node.next = null;
      node = next;
    }
  } finally {
    instance.size = 0;
    instance.head = null;
    instance.tail = null;
  }
}

/**
 * Retrieves the node at the specified index in a singly linked list.
 *
 * - Time Complexity: `O(n)`
 * - Space Complexity: `O(1)`
 *
 * @typeParam L - The type of the list.
 * @param instance - The list instance.
 * @param index - The zero-based `index` of the node to retrieve.
 * @returns The node at the specified `index`, or `undefined` if the `index` is not an integer or is out of bounds.
 */
export function nodeAt<L extends ISinglyLinkedList>(
  instance: L,
  index: number
) {
  if (!Number.isInteger(index) || index < 0 || index >= instance.size) {
    return undefined;
  }

  let node = instance.head as NonNullable<L['head']>;

  for (let i = 0; i < index && node.next; i++) {
    node = node.next;
  }

  return node;
}

/**
 * Removes and returns the last node from a singly linked list.
 *
 * - Time Complexity: `O(n)`
 * - Space Complexity: `O(1)`
 *
 * @typeParam L - The type of the list.
 * @param instance - The list instance.
 * @returns The removed node, or `undefined` if the list is empty.
 */
export function popNode<L extends ISinglyLinkedList>(instance: L) {
  if (!instance.head) {
    return;
  }

  let last: NonNullable<L['head']> = instance.head;
  let previous: L['head'] = null;

  while (last.next) {
    previous = last;
    last = last.next;
  }

  if (previous) {
    previous.next = null;
    instance.tail = previous;
  } else {
    instance.head = null;
    instance.tail = null;
  }

  instance.size -= 1;

  return last;
}

/**
 * Adds a node to the end of a singly linked list.
 *
 * The node's `next` pointer is reset to `null`, so it brings no former
 * successor with it.
 *
 * The node must not already be in a list.
 *
 * - Time Complexity: `O(1)`
 * - Space Complexity: `O(1)`
 *
 * @typeParam L - The type of the list.
 * @param instance - The list instance.
 * @param node - The node to add.
 */
export function pushNode<L extends ISinglyLinkedList>(
  instance: L,
  node: NonNullable<L['head']>
) {
  node.next = null;

  if (instance.tail) {
    instance.tail.next = node;
    instance.tail = node;
  } else {
    instance.head = node;
    instance.tail = node;
  }

  instance.size += 1;
}

/**
 * Removes and returns the first node from a singly linked list.
 *
 * - Time Complexity: `O(1)`
 * - Space Complexity: `O(1)`
 *
 * @typeParam L - The type of the list.
 * @param instance - The list instance.
 * @returns The removed node, or `undefined` if the list is empty.
 */
export function shiftNode<L extends ISinglyLinkedList>(instance: L) {
  if (!instance.head) {
    return;
  }

  const first: NonNullable<L['head']> = instance.head;

  if (first.next) {
    instance.head = first.next;
    first.next = null;
  } else {
    instance.head = null;
    instance.tail = null;
  }

  instance.size -= 1;

  return first;
}

/**
 * Adds a node to the beginning of a singly linked list.
 *
 * The node's `next` pointer is replaced by the current head, so it brings no
 * former successor with it.
 *
 * The node must not already be in a list.
 *
 * - Time Complexity: `O(1)`
 * - Space Complexity: `O(1)`
 *
 * @typeParam L - The type of the list.
 * @param instance - The list instance.
 * @param node - The node to add.
 */
export function unshiftNode<L extends ISinglyLinkedList>(
  instance: L,
  node: NonNullable<L['head']>
) {
  node.next = instance.head;

  if (instance.head) {
    instance.head = node;
  } else {
    instance.head = node;
    instance.tail = node;
  }

  instance.size += 1;
}
