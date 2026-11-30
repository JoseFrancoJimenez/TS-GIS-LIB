import '../../shared/layout.css';
import '../../shared/map-demo.css';
import type { ExampleSection } from '../section.types';
import { Button } from '@/ui/buttons';
import { Pill } from '@/ui/pill';

/** A notice that starts expanded, with the texts of its buttons. */
const noticePill = (): HTMLElement => {
    // A notice. `expanded` is the state: without it the pill starts
    // collapsed. `text` is what the pill says; the two labels are the
    // names a screen reader announces for the buttons, set as properties
    // like every text the component shows.
    const notice = new Pill();
    notice.text = 'Data accuracy';
    notice.expandLabel = 'Show the data accuracy notice';
    notice.collapseLabel = 'Hide the data accuracy notice';
    notice.expanded = true;

    // The content is whatever is added to it.
    const message = document.createElement('p');
    message.style.margin = '0';
    message.textContent =
        'Locations and coverage areas are meant for planning and may not be exact.';
    notice.addContent(message);

    const noticeBox = document.createElement('div');
    noticeBox.className = 'map-demo map-demo-centered';
    noticeBox.append(notice);

    return noticeBox;
};

/** A list of problems that floats over a map and is shown when there is one. Returns its box and the buttons that add and clear. */
const problemsPill = (): { box: HTMLElement; buttons: Button[] } => {
    // A list of problems, with nothing to show yet: the page hides the
    // whole pill with `hidden`.
    const problems = new Pill();
    problems.text = 'Problems';
    problems.expandLabel = 'Show the problems';
    problems.collapseLabel = 'Hide the problems';
    problems.hidden = true;
    // In a map, a pill floats over it: placed against a corner of the map,
    // with `stretch` as its most, which is the room it has left to the
    // edge of the map. The list can grow, and past that room it scrolls
    // while the × stays. (The box is the map here.)
    problems.style.position = 'absolute';
    problems.style.top = '0.5rem';
    problems.style.left = '0.5rem';
    // The map's corners keep a margin from its edge: so does this.
    problems.style.marginBottom = '0.5rem';
    problems.style.setProperty('--pill-max-width', 'stretch');
    problems.style.setProperty('--pill-max-height', 'stretch');

    const list = document.createElement('ul');
    list.style.margin = '0';
    list.style.paddingLeft = '1.25rem';
    problems.addContent(list);

    const problemsBox = document.createElement('div');
    problemsBox.className = 'map-demo';
    problemsBox.append(problems);

    // A new problem shows the pill and expands it, even if the user had
    // collapsed it. The page does it by setting `hidden` and `expanded`.
    const add = new Button();
    add.text = 'Add a problem';
    add.addEventListener('click', () => {
        const item = document.createElement('li');
        item.textContent = `Layer ${list.children.length + 1} did not load`;
        list.append(item);
        problems.hidden = false;
        problems.expanded = true;
    });

    const clear = new Button();
    clear.text = 'Clear the problems';
    clear.addEventListener('click', () => {
        list.replaceChildren();
        problems.hidden = true;
    });

    return { box: problemsBox, buttons: [add, clear] };
};

const pillSection: ExampleSection = {
    id: 'pill',
    title: 'Pill',
    sourcePath: 'src/ui/pill/pill.ts',
    description:
        'A box that collapses into a small round button and expands back: the × collapses it, the pill expands it. The first one is a notice that starts expanded. The second starts hidden: the page shows it and reopens it when a problem is added, because that rule is the page’s, not the pill’s. The list has a maximum height: past it, it scrolls. Drag the corner of a box to resize it.',
    render(container) {
        const { box, buttons } = problemsPill();

        const boxes = document.createElement('div');
        boxes.className = 'row row-start';
        boxes.append(noticePill(), box);

        const controls = document.createElement('div');
        controls.className = 'row';
        controls.append(...buttons);

        container.append(boxes, controls);
    },
};

export { pillSection };
