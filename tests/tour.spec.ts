import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

test.use({viewport:{width:960,height:720}});

test('keyboard tour restores custom camera and respects dialog Escape',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/');
 const canvas=page.locator('#canvas-container');
 await canvas.press('ArrowRight');
 await canvas.press('+');
 const mouth=page.locator('[data-part="mouth"]');
 await mouth.click();
 // Measure only after the camera and the projected hotspots have rendered.
 const projectedMouth=async()=>{
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  return mouth.boundingBox();
 };
 const before=await projectedMouth();
 expect(before).not.toBeNull();
 const start=page.locator('#tour-start');
 await start.press('Enter');
 const title=page.locator('#tour-title');
 await expect(title).toHaveText('Cephalic fins');
 await expect(page.locator('#tour-back')).toBeDisabled();
 await page.keyboard.press('ArrowRight');
 await expect(title).toHaveText('Mouth & filter plates');
 await expect(page.locator('#tour-copy')).toContainText('not reconstructed');
 await page.keyboard.press('ArrowLeft');
 await expect(title).toHaveText('Cephalic fins');
 await page.locator('#about-open').click();
 await page.keyboard.press('Escape');
 await expect(title).toBeVisible();
 await canvas.press('ArrowLeft');
 await page.keyboard.press('Escape');
 await expect(start).toBeFocused();
 await expect(page.locator('#detail-title')).toHaveText('Mouth & filter plates');
 expect(await projectedMouth()).toEqual(before);
 await expect(page.getByRole('button',{name:'Play swimming'})).toBeEnabled();
});

test('exit during transition preserves isolated dissection and playback',async({page})=>{
 await page.goto('/');
 await page.locator('#dissect').click();
 await page.locator('[data-part="skeleton"]').click();
 await page.locator('#focus-part').click();
 await page.locator('#tour-start').click();
 await page.locator('#tour-next').click();
 await page.locator('#tour-exit').click();
 await expect(page.locator('#dissect')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#detail-title')).toHaveText('Cartilage framework');
 await expect(page.locator('#focus-part')).toHaveText('Show all parts');
 await expect(page.locator('.hotspot:visible')).toHaveCount(0);
 await page.locator('#dissect').click();
 await expect(page.getByRole('button',{name:'Pause swimming'})).toBeEnabled();
});

test.describe('offline standalone',()=>{
 test.use({viewport:{width:360,height:640},hasTouch:true,reducedMotion:'reduce',offline:true});
 test('touch tour fits on a phone and finishes back in the explorer',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.setContent(await readFile('standalone/Mantaray.html','utf8'));
  await page.locator('#tour-start').tap();
  const next=page.locator('#tour-next');
  await next.tap();
  await page.locator('#tour-back').tap();
  for(const [index,title] of ['Cephalic fins','Mouth & filter plates','Gill slits'].entries()){
   await expect(page.locator('#tour-step')).toHaveText(`Stop ${index+1} of 3`);
   await expect(page.locator('#tour-title')).toHaveText(title);
   await expect(next).toBeInViewport({ratio:1});
   await expect(page.locator('#tour-exit')).toBeInViewport({ratio:1});
   const canvas=await page.locator('canvas').boundingBox();
   const panel=await page.locator('#tour').boundingBox();
   expect(canvas!.y+canvas!.height).toBeLessThanOrEqual(panel!.y+1);
   if(index===2)await expect(next).toHaveText('Finish');
   await next.tap();
  }
  await expect(page.locator('#tour')).toBeHidden();
  await expect(page.locator('#dissect')).toBeVisible();
  expect(errors).toEqual([]);
 });
});
