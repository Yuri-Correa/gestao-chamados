import type { TicketCategoryTreeItem } from '../types'

export function flattenCategoryOptions(tree: TicketCategoryTreeItem[]): TicketCategoryTreeItem[] {
  return tree.flatMap((parent) => [parent, ...parent.children])
}

export function getCategorySelection(
  tree: TicketCategoryTreeItem[],
  categoryItemId?: string | null,
): {
  parentId: string
  childId: string
  suggestedPriority: TicketCategoryTreeItem['defaultPriority']
} | null {
  for (const parent of tree) {
    if (parent.id === categoryItemId) {
      return {
        parentId: parent.id,
        childId: '',
        suggestedPriority: parent.defaultPriority,
      }
    }

    const child = parent.children.find((c) => c.id === categoryItemId)
    if (child) {
      return {
        parentId: parent.id,
        childId: child.id,
        suggestedPriority: child.defaultPriority,
      }
    }
  }

  if (tree.length === 0) return null
  const first = tree[0]
  return {
    parentId: first.id,
    childId: '',
    suggestedPriority: first.defaultPriority,
  }
}

export function getLeafCategoryId(parentId: string, childId: string): string {
  return childId || parentId
}
