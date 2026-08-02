[Try the metronome here →](https://nick.org.nz/metronome/metronome)

## Overview

**Tempo Shifting Metronome** is a browser based metronome app, with the ability to automatically adjust the tempo while playing. 

A metronome is used by musicians when learning a new piece, warming up before playing, or practising speed and dexterity exercises. In each of these cases it is useful to start at a slower tempo and gradually increase the tempo as proficiency grows. Ideally the tempo increases are small, incremental, and frequent. The player has to stop playing and select a new tempo each time, which is cumbersome and distracts from the focus on playing. This inspired me to create a tempo shifting metronome, which can increase the tempo gradually while playing, based on user-set parameters.

## Using the Metronome

The main metronome box contains standard controls, along with the ability to set the time signature and note divisions. 

The **Sounds** panel on the left allows you to adjust the sound of the metronome. Expand the panel by clicking on the **Sounds** header bar to access the controls. The three sounds from top to bottom are:  
- First beat of each measure
- Each subsequent beat
- Note divisions

You can change the **Volume** and **Pitch** of each sound with the slider bars, or change the base **Sound** with the left and right buttons.

## Using the Tempo Shift

Expand the **Tempo Shift** section on the right by clicking on the header bar. When the **Tempo Shift** panel is expanded, tempo shift functionality will be turned on automatically. The tempo will gradually shift from the **Start Tempo** to the **End Tempo**. The tempo will hold for the specified number of **Bars**, then **Increase** by the specified number of beats per minute.

For example - by default we have **Start Tempo** 120; **End Tempo** 170; **Bars** 4; **Increase** 5. The metronome will play at 120 BPM for 4 bars, 125 BPM for 4 bars, 130 BPM for 4 bars, and so on until it reaches the **End Tempo** of 170 BPM. Click the **Tempo Shift** title bar again to collapse the panel and turn off tempo shifting.

**Count In** lets you select how many beats you would like to play to 'count you in' before the tempo shift function starts. This is useful to allow you time to get ready after pressing the **Start** button. If you do not want any count in it can be set to 0. **Count In Each Change** will 'count in' the specified number of beats each time the tempo changes, which can help you to adjust to each new tempo before resuming play. 

## License

Released under MIT license.
