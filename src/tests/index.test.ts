// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import * as Lib from '@/index';

describe('the index of the library', () => {
    it('has a namespace for every component of ui', () => {
        expect(Object.keys(Lib)).toEqual(
            expect.arrayContaining([
                'MapUIShell',
                'Button',
                'Switch',
                'Badges',
                'Panel',
                'Pill',
                'LoadingIndicator',
                'Toolbar',
                'Popup',
                'Toolbox',
                'Dropdown',
                'Select',
                'Slider',
                'Typeahead',
                'NestedList',
                'Combobox',
            ])
        );
    });

    it('has a namespace for every widget', () => {
        expect(Object.keys(Lib)).toEqual(
            expect.arrayContaining([
                'DragButton',
                'HomeButton',
                'LayersFilter',
                'Legend',
                'LocationSearch',
                'ZoomControl',
                'Toc',
            ])
        );
    });

    it('has the base classes, the toolbar builder and the map', () => {
        expect(Object.keys(Lib)).toEqual(
            expect.arrayContaining([
                'Evented',
                'WebComponent',
                'GISApplication',
                'ToolbarBuilder',
                'Mapping',
            ])
        );
    });

    it('gives each namespace the class it is named after', () => {
        expect(Lib.Button.Button).toBeTypeOf('function');
        expect(Lib.Button.ToggleButton).toBeTypeOf('function');
        expect(Lib.Toc.Toc).toBeTypeOf('function');
        expect(Lib.Legend.Legend).toBeTypeOf('function');
        expect(Lib.ZoomControl.ZoomControl).toBeTypeOf('function');
        expect(Lib.Select.Select).toBeTypeOf('function');
        expect(Lib.Slider.Slider).toBeTypeOf('function');
        expect(Lib.Combobox.Combobox).toBeTypeOf('function');
        expect(Lib.ToolbarBuilder.ToolbarBuilder).toBeTypeOf('function');
        expect(Lib.Mapping.OlLibMap).toBeTypeOf('function');
    });
});
