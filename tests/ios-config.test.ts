/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL('../ios/App/' + path, import.meta.url), 'utf8');

// A phone in none of fr, en, pt must get English: iOS falls back to the development region.
describe('iOS development region', () => {
  it('is English, with French still a known region', () => {
    expect(read('App/Info.plist')).toMatch(/<key>CFBundleDevelopmentRegion<\/key>\s*<string>en<\/string>/);
    const project = read('App.xcodeproj/project.pbxproj');
    expect(project).toContain('developmentRegion = en;');
    expect(project).toMatch(/knownRegions = \(\s*fr,\s*en,\s*"pt-PT",/);
  });
  it('asks for the photo library in English by default', () => {
    expect(read('App/Info.plist')).toMatch(/<key>NSPhotoLibraryAddUsageDescription<\/key>\s*<string>To save the picture of your game to your photos\.<\/string>/);
  });
});
