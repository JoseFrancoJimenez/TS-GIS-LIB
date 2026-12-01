import type { WebComponent } from './web-component';

/** The class (or classes) a component adds to its host: see `rootClass`. */
type RootClasses = string | readonly string[];

type ElemsRecord = Record<string, HTMLElement>;

/** `Then` if `X` and `Y` are the same type (`readonly` makes them differ). */
type IfEquals<X, Y, Then, Else> =
    (<G>() => G extends X ? 1 : 2) extends <G>() => G extends Y ? 1 : 2
        ? Then
        : Else;

/** The properties of `T` that can be set: not the read-only ones. */
type Writable<T> = Pick<
    T,
    {
        [P in keyof T]-?: IfEquals<
            { [Q in P]: T[P] },
            { -readonly [Q in P]: T[P] },
            P,
            never
        >;
    }[keyof T]
>;

/**
 * What `configure()` takes: the properties of the component that can be set,
 * all optional, and the `disabled` of any component and the `title`, `hidden`,
 * `id` and `className` of any element.
 * What `WebComponent` itself has (`render()`, `elems`...) is left out first:
 * `configure` is one of those, and looking at it would make the type refer to
 * itself. It is not told apart from a method, so a method of the component
 * would be accepted as a key.
 */
type ComponentProps<T extends WebComponent> = Partial<
    Writable<Omit<T, keyof WebComponent>>
> &
    Partial<Pick<HTMLElement, 'title' | 'hidden' | 'id' | 'className'>> &
    Partial<Pick<WebComponent, 'disabled'>>;

export type { RootClasses, ElemsRecord, IfEquals, Writable, ComponentProps };
