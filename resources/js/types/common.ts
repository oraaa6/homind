export type NamedEntity<Id extends number | string = number> = {
    id: Id;
    name: string;
};
