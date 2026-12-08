import 'package:material_ui/material_ui.dart';

class App extends StatelessWidget {
  const App({super.key});

  @override
  Widget build(BuildContext context) {
    return const MaterialApp(
      title: 'Remote Tech Jobs',
      home: Scaffold(body: Center(child: Text('Remote Tech Jobs'))),
    );
  }
}
