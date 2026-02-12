import { type Column } from "@tanstack/react-table";

export interface DataTableFilterField<TData> {
  label: string;
  value: keyof TData;
  placeholder?: string;
  options?: { label: string; value: string; icon?: React.ComponentType<{ className?: string }> }[];
}

export interface DataTableSearchableColumn<TData> {
  id: keyof TData;
  title: string;
}

export interface DataTableFilterableColumn<TData>
  extends DataTableSearchableColumn<TData> {
  options: { label: string; value: string; icon?: React.ComponentType<{ className?: string }> }[];
}

export function getColumnPinningStyle<TData>({
  column,
}: {
  column: Column<TData>;
}): React.CSSProperties {
  const isPinned = column.getIsPinned();
  return {
    left: isPinned === "left" ? `${column.getStart("left")}px` : undefined,
    right: isPinned === "right" ? `${column.getAfter("right")}px` : undefined,
    opacity: isPinned ? 0.97 : 1,
    position: isPinned ? "sticky" : "relative",
    width: column.getSize(),
    zIndex: isPinned ? 1 : 0,
  };
}

export function getFilterOperators(filterVariant: string) {
  const operatorMap: Record<string, { label: string; value: string }[]> = {
    text: [
      { label: "Contains", value: "iLike" },
      { label: "Does not contain", value: "notILike" },
      { label: "Is", value: "eq" },
      { label: "Is not", value: "ne" },
      { label: "Is empty", value: "isEmpty" },
      { label: "Is not empty", value: "isNotEmpty" },
    ],
    number: [
      { label: "Is", value: "eq" },
      { label: "Is not", value: "ne" },
      { label: "Is less than", value: "lt" },
      { label: "Is less than or equal to", value: "lte" },
      { label: "Is greater than", value: "gt" },
      { label: "Is greater than or equal to", value: "gte" },
      { label: "Is between", value: "isBetween" },
      { label: "Is empty", value: "isEmpty" },
      { label: "Is not empty", value: "isNotEmpty" },
    ],
    range: [
      { label: "Is", value: "eq" },
      { label: "Is not", value: "ne" },
      { label: "Is less than", value: "lt" },
      { label: "Is less than or equal to", value: "lte" },
      { label: "Is greater than", value: "gt" },
      { label: "Is greater than or equal to", value: "gte" },
      { label: "Is between", value: "isBetween" },
      { label: "Is empty", value: "isEmpty" },
      { label: "Is not empty", value: "isNotEmpty" },
    ],
    date: [
      { label: "Is", value: "eq" },
      { label: "Is not", value: "ne" },
      { label: "Is before", value: "lt" },
      { label: "Is after", value: "gt" },
      { label: "Is on or before", value: "lte" },
      { label: "Is on or after", value: "gte" },
      { label: "Is between", value: "isBetween" },
      { label: "Is relative to today", value: "isRelativeToToday" },
      { label: "Is empty", value: "isEmpty" },
      { label: "Is not empty", value: "isNotEmpty" },
    ],
    dateRange: [
      { label: "Is", value: "eq" },
      { label: "Is not", value: "ne" },
      { label: "Is before", value: "lt" },
      { label: "Is after", value: "gt" },
      { label: "Is on or before", value: "lte" },
      { label: "Is on or after", value: "gte" },
      { label: "Is between", value: "isBetween" },
      { label: "Is relative to today", value: "isRelativeToToday" },
      { label: "Is empty", value: "isEmpty" },
      { label: "Is not empty", value: "isNotEmpty" },
    ],
    boolean: [
      { label: "Is", value: "eq" },
      { label: "Is not", value: "ne" },
    ],
    select: [
      { label: "Is", value: "eq" },
      { label: "Is not", value: "ne" },
      { label: "Is empty", value: "isEmpty" },
      { label: "Is not empty", value: "isNotEmpty" },
    ],
    multiSelect: [
      { label: "Has any of", value: "inArray" },
      { label: "Has none of", value: "notInArray" },
      { label: "Is empty", value: "isEmpty" },
      { label: "Is not empty", value: "isNotEmpty" },
    ],
  };

  return operatorMap[filterVariant] ?? operatorMap["text"];
}

export function getDefaultFilterOperator(filterVariant: string) {
  const operators = getFilterOperators(filterVariant);

  return operators[0]?.value ?? (filterVariant === "text" ? "iLike" : "eq");
}
